package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// sign mirrors the API's push.Sign.
func sign(secret, body string) string {
	m := hmac.New(sha256.New, []byte(secret))
	m.Write([]byte(body))
	return "sha256=" + hex.EncodeToString(m.Sum(nil))
}

type recorder struct {
	got []Device
	err error
}

func (r *recorder) Deliver(_ context.Context, _ Notification, d Device) error {
	r.got = append(r.got, d)
	return r.err
}

const body = `{"notificationId":"n1","userId":"u1","kind":"game.joined","locale":"fr",` +
	`"data":{"gameTitle":"Five-a-side"},"devices":[{"platform":"web","token":"t1"},{"platform":"android","token":"t2"}]}`

func post(t *testing.T, h http.Handler, signature string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/push", strings.NewReader(body))
	if signature != "" {
		req.Header.Set(SignatureHeader, signature)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func quiet() *slog.Logger { return slog.New(slog.NewTextHandler(io.Discard, nil)) }

func TestDeliversSignedRequests(t *testing.T) {
	r := &recorder{}
	rec := post(t, Handler("ci-only-secret", r, quiet()), sign("ci-only-secret", body))
	if rec.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want 204: %s", rec.Code, rec.Body)
	}
	if len(r.got) != 2 || r.got[0].Token != "t1" || r.got[1].Platform != "android" {
		t.Fatalf("deliveries = %+v", r.got)
	}
}

func TestRejectsBadSignatures(t *testing.T) {
	for name, sig := range map[string]string{
		"missing":    "",
		"wrong key":  sign("another-secret", body),
		"not hex":    "sha256=zz",
		"bad prefix": strings.TrimPrefix(sign("ci-only-secret", body), "sha256="),
	} {
		t.Run(name, func(t *testing.T) {
			r := &recorder{}
			rec := post(t, Handler("ci-only-secret", r, quiet()), sig)
			if rec.Code != http.StatusUnauthorized || len(r.got) != 0 {
				t.Fatalf("status = %d, deliveries = %d; want 401 and none", rec.Code, len(r.got))
			}
		})
	}
}

func TestAcceptsUnsignedWithoutSecret(t *testing.T) {
	r := &recorder{}
	if rec := post(t, Handler("", r, quiet()), ""); rec.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want 204", rec.Code)
	}
}

func TestFailedDeliveryAsksForRetry(t *testing.T) {
	r := &recorder{err: errors.New("provider down")}
	if rec := post(t, Handler("", r, quiet()), ""); rec.Code != http.StatusBadGateway {
		t.Fatalf("status = %d, want 502", rec.Code)
	}
}
