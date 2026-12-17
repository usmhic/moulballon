// Package payments integrates online card payments behind a small provider
// interface. Two providers ship today:
//
//   - cmi: the Centre Monétique Interbancaire 3D hosted payment page, the
//     standard card gateway for Moroccan merchants (hash algorithm "ver3").
//   - sandbox: a fake gateway for development and automated tests.
//
// Paying cash at the venue needs no provider and is always available.
package payments

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/usmhic/moulballon/api/internal/config"
)

// ErrBadSignature is returned when a gateway callback fails verification.
var ErrBadSignature = errors.New("payments: invalid callback signature")

// CheckoutRequest describes what the payer must pay.
type CheckoutRequest struct {
	OrderID     string
	AmountCents int
	OkURL       string
	FailURL     string
	CallbackURL string
	ShopURL     string
	Email       string
	Name        string
	Lang        string
}

// Form is an HTML form that sends the payer's browser to the gateway.
type Form struct {
	Action     string
	Fields     map[string]string
	AutoSubmit bool
}

// Result is a verified gateway notification.
type Result struct {
	OrderID     string
	Approved    bool
	ProviderRef string
	Raw         map[string]string
}

// Provider is an online payment gateway.
type Provider interface {
	Name() string
	Checkout(req CheckoutRequest) (Form, error)
	VerifyCallback(form url.Values) (Result, error)
	// CallbackReply is the body the gateway expects in response to its callback.
	CallbackReply(approved bool) string
}

// New returns the configured provider, or nil when online payment is disabled.
func New(cfg config.PaymentsConfig, publicURL string, secret []byte) Provider {
	switch cfg.Provider {
	case "cmi":
		return &CMI{ClientID: cfg.CMIClientID, StoreKey: cfg.CMIStoreKey, GatewayURL: cfg.CMIGatewayURL}
	case "sandbox":
		return &Sandbox{ActionURL: publicURL + "/v1/payments/sandbox/complete", Signer: NewSigner(secret)}
	}
	return nil
}

// NewOrderID returns a short unique order id accepted by gateways (alphanumeric).
func NewOrderID() string {
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	return "MB" + strconv.FormatInt(time.Now().Unix(), 36) + strings.ToUpper(hex.EncodeToString(b))
}

// FormatAmount renders cents as a decimal amount ("150.00").
func FormatAmount(cents int) string {
	return fmt.Sprintf("%d.%02d", cents/100, cents%100)
}

// ---------------------------------------------------------------------------
// CMI
// ---------------------------------------------------------------------------

// CMI is the Centre Monétique Interbancaire hosted payment page.
type CMI struct {
	ClientID   string
	StoreKey   string
	GatewayURL string
}

// Name implements Provider.
func (c *CMI) Name() string { return "cmi" }

// Checkout builds the signed form posted to CMI's 3D hosted page.
func (c *CMI) Checkout(r CheckoutRequest) (Form, error) {
	lang := r.Lang
	if lang != "ar" && lang != "en" {
		lang = "fr"
	}
	rnd := make([]byte, 10)
	_, _ = rand.Read(rnd)
	fields := map[string]string{
		"clientid":         c.ClientID,
		"amount":           FormatAmount(r.AmountCents),
		"currency":         "504", // ISO 4217 numeric code for MAD
		"oid":              r.OrderID,
		"okUrl":            r.OkURL,
		"failUrl":          r.FailURL,
		"callbackUrl":      r.CallbackURL,
		"shopurl":          r.ShopURL,
		"TranType":         "PreAuth",
		"storetype":        "3D_PAY_HOSTING",
		"hashAlgorithm":    "ver3",
		"lang":             lang,
		"rnd":              hex.EncodeToString(rnd),
		"BillToName":       r.Name,
		"email":            r.Email,
		"encoding":         "UTF-8",
		"AutoRedirect":     "true",
		"CallbackResponse": "true",
	}
	fields["hash"] = CMIHash(fields, c.StoreKey)
	return Form{Action: c.GatewayURL, Fields: fields, AutoSubmit: true}, nil
}

// VerifyCallback checks the HASH of a CMI server-to-server callback.
func (c *CMI) VerifyCallback(form url.Values) (Result, error) {
	params := map[string]string{}
	for k, v := range form {
		if len(v) > 0 {
			params[k] = v[0]
		}
	}
	got := params["HASH"]
	if got == "" {
		got = params["hash"]
	}
	want := CMIHash(params, c.StoreKey)
	if got == "" || !hmac.Equal([]byte(got), []byte(want)) {
		return Result{}, ErrBadSignature
	}
	return Result{
		OrderID:     params["oid"],
		Approved:    params["ProcReturnCode"] == "00" && strings.EqualFold(params["Response"], "Approved"),
		ProviderRef: params["TransId"],
		Raw:         params,
	}, nil
}

// CallbackReply tells CMI to capture (or not) the pre-authorised amount.
func (c *CMI) CallbackReply(approved bool) string {
	if approved {
		return "ACTION=POSTAUTH"
	}
	return "FAILURE"
}

// CMIHash computes the "ver3" hash: parameters sorted case-insensitively by name
// (excluding hash and encoding), values escaped (\ -> \\, | -> \|) and joined
// with '|', followed by the escaped store key; SHA-512, base64 encoded.
func CMIHash(params map[string]string, storeKey string) string {
	keys := make([]string, 0, len(params))
	for k := range params {
		lk := strings.ToLower(k)
		if lk == "hash" || lk == "encoding" {
			continue
		}
		keys = append(keys, k)
	}
	sort.SliceStable(keys, func(i, j int) bool { return strings.ToLower(keys[i]) < strings.ToLower(keys[j]) })
	esc := strings.NewReplacer(`\`, `\\`, `|`, `\|`)
	var b strings.Builder
	for _, k := range keys {
		b.WriteString(esc.Replace(strings.TrimSpace(params[k])))
		b.WriteByte('|')
	}
	b.WriteString(esc.Replace(strings.TrimSpace(storeKey)))
	sum := sha512.Sum512([]byte(b.String()))
	return base64.StdEncoding.EncodeToString(sum[:])
}

// ---------------------------------------------------------------------------
// Sandbox
// ---------------------------------------------------------------------------

// Sandbox is a fake gateway: its page lets the developer approve or decline.
type Sandbox struct {
	ActionURL string
	Signer    *Signer
}

// Name implements Provider.
func (s *Sandbox) Name() string { return "sandbox" }

// Checkout renders an approve/decline form posting back to the API.
func (s *Sandbox) Checkout(r CheckoutRequest) (Form, error) {
	exp := time.Now().Add(30 * time.Minute)
	return Form{Action: s.ActionURL, Fields: map[string]string{
		"oid":     r.OrderID,
		"amount":  FormatAmount(r.AmountCents),
		"okUrl":   r.OkURL,
		"failUrl": r.FailURL,
		"exp":     strconv.FormatInt(exp.Unix(), 10),
		"sig":     s.Signer.Sign(r.OrderID, exp),
	}}, nil
}

// VerifyCallback validates the sandbox form submission.
func (s *Sandbox) VerifyCallback(form url.Values) (Result, error) {
	oid := form.Get("oid")
	exp, err := strconv.ParseInt(form.Get("exp"), 10, 64)
	if err != nil || !s.Signer.Verify(oid, time.Unix(exp, 0), form.Get("sig")) {
		return Result{}, ErrBadSignature
	}
	return Result{OrderID: oid, Approved: form.Get("outcome") == "approve", ProviderRef: "sandbox-" + oid,
		Raw: map[string]string{"outcome": form.Get("outcome")}}, nil
}

// CallbackReply implements Provider.
func (s *Sandbox) CallbackReply(approved bool) string {
	if approved {
		return "APPROVED"
	}
	return "DECLINED"
}

// ---------------------------------------------------------------------------
// Signed links
// ---------------------------------------------------------------------------

// Signer creates expiring HMAC signatures for links opened outside the app
// (e.g. the checkout page opened in a browser from the mobile app).
type Signer struct{ key []byte }

// NewSigner derives a dedicated key from the application secret.
func NewSigner(secret []byte) *Signer {
	m := hmac.New(sha256.New, secret)
	m.Write([]byte("moulballon/payments/link"))
	return &Signer{key: m.Sum(nil)}
}

// Sign signs value until exp.
func (s *Signer) Sign(value string, exp time.Time) string {
	m := hmac.New(sha256.New, s.key)
	fmt.Fprintf(m, "%s.%d", value, exp.Unix())
	return base64.RawURLEncoding.EncodeToString(m.Sum(nil))
}

// Verify checks a signature and its expiry.
func (s *Signer) Verify(value string, exp time.Time, sig string) bool {
	if time.Now().After(exp) {
		return false
	}
	return hmac.Equal([]byte(s.Sign(value, exp)), []byte(sig))
}
