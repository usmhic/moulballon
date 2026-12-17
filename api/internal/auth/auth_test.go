package auth

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestPasswordRoundTrip(t *testing.T) {
	h, err := HashPassword("correct horse battery")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(h, "$argon2id$v=19$") {
		t.Fatalf("unexpected hash format %q", h)
	}
	ok, err := VerifyPassword("correct horse battery", h)
	if err != nil || !ok {
		t.Fatalf("verify failed: %v", err)
	}
	if ok, _ := VerifyPassword("wrong", h); ok {
		t.Fatal("wrong password accepted")
	}
	if _, err := VerifyPassword("x", "$bcrypt$foo"); err == nil {
		t.Fatal("expected error for unsupported hash")
	}
	h2, _ := HashPassword("correct horse battery")
	if h == h2 {
		t.Fatal("hashes must be salted")
	}
}

func TestTokens(t *testing.T) {
	secret := []byte(strings.Repeat("s", 32))
	tok := NewTokens(secret, time.Minute)
	id := uuid.New()
	s, exp, err := tok.Issue(id, "owner")
	if err != nil {
		t.Fatal(err)
	}
	if time.Until(exp) > time.Minute || time.Until(exp) < 50*time.Second {
		t.Fatalf("unexpected expiry %v", exp)
	}
	p, err := tok.Parse(s)
	if err != nil || p.UserID != id || p.Role != "owner" {
		t.Fatalf("parse: %+v %v", p, err)
	}

	other := NewTokens([]byte(strings.Repeat("o", 32)), time.Minute)
	if _, err := other.Parse(s); err == nil {
		t.Fatal("token signed with another secret accepted")
	}

	expired := NewTokens(secret, time.Minute)
	expired.now = func() time.Time { return time.Now().Add(-time.Hour) }
	old, _, _ := expired.Issue(id, "player")
	if _, err := tok.Parse(old); err == nil {
		t.Fatal("expired token accepted")
	}
	if _, err := tok.Parse("not.a.jwt"); err == nil {
		t.Fatal("garbage accepted")
	}
}

func TestOpaqueTokens(t *testing.T) {
	a, ha, err := NewOpaqueToken()
	if err != nil {
		t.Fatal(err)
	}
	b, _, _ := NewOpaqueToken()
	if a == b || len(a) < 40 {
		t.Fatal("tokens must be random and long")
	}
	if string(HashToken(a)) != string(ha) {
		t.Fatal("hash mismatch")
	}
	code := RandomCode(8)
	if len(code) != 8 || strings.ContainsAny(code, "0O1I") {
		t.Fatalf("bad code %q", code)
	}
}

func TestContext(t *testing.T) {
	ctx := context.Background()
	if _, ok := FromContext(ctx); ok {
		t.Fatal("empty context has no principal")
	}
	p := Principal{UserID: uuid.New(), Role: "player"}
	got, ok := FromContext(WithPrincipal(ctx, p))
	if !ok || got != p {
		t.Fatal("principal round trip failed")
	}
}
