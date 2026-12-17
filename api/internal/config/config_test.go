package config

import (
	"strings"
	"testing"
	"time"
)

func TestLoadDefaults(t *testing.T) {
	t.Setenv("APP_ENV", "development")
	t.Setenv("JWT_SECRET", "")
	c, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if c.HTTPAddr != ":8080" || c.AccessTokenTTL != 15*time.Minute {
		t.Fatalf("unexpected defaults: %+v", c)
	}
	if len(c.JWTSecret) < 32 {
		t.Fatal("development should fall back to a long dev secret")
	}
}

func TestProductionRequiresSecret(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("JWT_SECRET", "")
	if _, err := Load(); err == nil || !strings.Contains(err.Error(), "JWT_SECRET is required") {
		t.Fatalf("expected JWT_SECRET error, got %v", err)
	}
}

func TestProductionRejectsSandboxPayments(t *testing.T) {
	t.Setenv("APP_ENV", "production")
	t.Setenv("JWT_SECRET", strings.Repeat("x", 40))
	t.Setenv("PAYMENT_PROVIDER", "sandbox")
	if _, err := Load(); err == nil || !strings.Contains(err.Error(), "sandbox") {
		t.Fatalf("expected sandbox error, got %v", err)
	}
}

func TestInvalidValues(t *testing.T) {
	t.Setenv("APP_ENV", "development")
	t.Setenv("SMTP_PORT", "abc")
	t.Setenv("CORS_ORIGINS", "https://a.ma, https://b.ma ,")
	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "SMTP_PORT") {
		t.Fatalf("expected SMTP_PORT error, got %v", err)
	}
	t.Setenv("SMTP_PORT", "25")
	c, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if len(c.CORSOrigins) != 2 || c.CORSOrigins[1] != "https://b.ma" {
		t.Fatalf("CORS list parsed wrong: %#v", c.CORSOrigins)
	}
}
