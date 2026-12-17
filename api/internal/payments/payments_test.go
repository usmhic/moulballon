package payments

import (
	"crypto/sha512"
	"encoding/base64"
	"errors"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/usmhic/moulballon/api/internal/config"
)

func TestCMIHashMatchesSpec(t *testing.T) {
	params := map[string]string{
		"oid":        "ORDER1",
		"amount":     "150.00",
		"clientid":   "600000000",
		"BillToName": `A|B\C`,
		"encoding":   "UTF-8", // excluded
		"hash":       "x",     // excluded
	}
	// Sorted case-insensitively: amount, BillToName, clientid, oid.
	plain := `150.00|A\|B\\C|600000000|ORDER1|STORE\|KEY`
	sum := sha512.Sum512([]byte(plain))
	want := base64.StdEncoding.EncodeToString(sum[:])
	if got := CMIHash(params, "STORE|KEY"); got != want {
		t.Fatalf("hash mismatch\n got %s\nwant %s", got, want)
	}
}

func TestCMICheckoutAndCallback(t *testing.T) {
	c := &CMI{ClientID: "600000000", StoreKey: "TEST1234", GatewayURL: "https://testpayment.cmi.co.ma/fim/est3Dgate"}
	form, err := c.Checkout(CheckoutRequest{OrderID: "MB1", AmountCents: 25050, Lang: "de", Email: "p@x.ma", Name: "Player"})
	if err != nil {
		t.Fatal(err)
	}
	if form.Fields["amount"] != "250.50" || form.Fields["currency"] != "504" || form.Fields["lang"] != "fr" || !form.AutoSubmit {
		t.Fatalf("unexpected form: %+v", form.Fields)
	}
	if form.Fields["hash"] != CMIHash(form.Fields, "TEST1234") {
		t.Fatal("form hash invalid")
	}

	cb := map[string]string{"oid": "MB1", "ProcReturnCode": "00", "Response": "Approved", "TransId": "T42", "amount": "250.50"}
	cb["HASH"] = CMIHash(cb, "TEST1234")
	values := url.Values{}
	for k, v := range cb {
		values.Set(k, v)
	}
	res, err := c.VerifyCallback(values)
	if err != nil || !res.Approved || res.OrderID != "MB1" || res.ProviderRef != "T42" {
		t.Fatalf("callback rejected: %+v %v", res, err)
	}
	if c.CallbackReply(true) != "ACTION=POSTAUTH" || c.CallbackReply(false) != "FAILURE" {
		t.Fatal("reply")
	}

	values.Set("amount", "1.00") // tampered
	if _, err := c.VerifyCallback(values); !errors.Is(err, ErrBadSignature) {
		t.Fatal("tampered callback accepted")
	}
	declined := map[string]string{"oid": "MB1", "ProcReturnCode": "05", "Response": "Declined"}
	declined["HASH"] = CMIHash(declined, "TEST1234")
	v2 := url.Values{}
	for k, v := range declined {
		v2.Set(k, v)
	}
	if res, err := c.VerifyCallback(v2); err != nil || res.Approved {
		t.Fatal("declined payment must verify but not approve")
	}
}

func TestSandboxAndSigner(t *testing.T) {
	p := New(config.PaymentsConfig{Provider: "sandbox"}, "http://api", []byte(strings.Repeat("k", 32)))
	form, _ := p.Checkout(CheckoutRequest{OrderID: "MB2", AmountCents: 10000})
	if form.Action != "http://api/v1/payments/sandbox/complete" || form.AutoSubmit {
		t.Fatalf("sandbox form: %+v", form)
	}
	v := url.Values{}
	for k, val := range form.Fields {
		v.Set(k, val)
	}
	v.Set("outcome", "approve")
	res, err := p.VerifyCallback(v)
	if err != nil || !res.Approved || res.OrderID != "MB2" {
		t.Fatalf("sandbox approve failed: %+v %v", res, err)
	}
	v.Set("oid", "OTHER")
	if _, err := p.VerifyCallback(v); err == nil {
		t.Fatal("forged order accepted")
	}

	s := NewSigner([]byte("secret"))
	exp := time.Now().Add(time.Minute)
	sig := s.Sign("abc", exp)
	if !s.Verify("abc", exp, sig) || s.Verify("abd", exp, sig) || s.Verify("abc", time.Now().Add(-time.Second), s.Sign("abc", time.Now().Add(-time.Second))) {
		t.Fatal("signer")
	}
	if New(config.PaymentsConfig{Provider: "none"}, "", nil) != nil {
		t.Fatal("none -> nil provider")
	}
	if FormatAmount(5) != "0.05" || !strings.HasPrefix(NewOrderID(), "MB") {
		t.Fatal("helpers")
	}
}
