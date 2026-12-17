// Package config loads runtime configuration from environment variables.
// Every variable is documented in docs/configuration.md and api/.env.example.
package config

import (
	"errors"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// Config is the fully-resolved API configuration.
type Config struct {
	Env             string // development | test | production
	HTTPAddr        string
	DatabaseURL     string
	JWTSecret       []byte
	AccessTokenTTL  time.Duration
	RefreshTokenTTL time.Duration
	// PublicURL is the externally reachable base URL of this API (media links, payment callbacks).
	PublicURL string
	// WebURL is the base URL of the web app (links in e-mails, payment return pages).
	WebURL         string
	CORSOrigins    []string
	TrustProxy     bool
	MigrateOnStart bool
	WorkerEnabled  bool
	LogLevel       string
	LogFormat      string // text | json

	Storage  StorageConfig
	SMTP     SMTPConfig
	Payments PaymentsConfig
	Push     PushConfig
}

// StorageConfig selects where uploaded photos are kept.
type StorageConfig struct {
	Driver      string // local | s3
	LocalDir    string
	S3Endpoint  string
	S3Region    string
	S3Bucket    string
	S3AccessKey string
	S3SecretKey string
	S3UseSSL    bool
	S3PublicURL string
}

// SMTPConfig configures transactional e-mail. Empty Host logs e-mails instead.
type SMTPConfig struct {
	Host     string
	Port     int
	Username string
	Password string
	From     string
}

// PaymentsConfig selects the online payment provider.
type PaymentsConfig struct {
	Provider      string // none | sandbox | cmi
	CMIClientID   string
	CMIStoreKey   string
	CMIGatewayURL string
}

// PushConfig selects how notifications are pushed to devices.
type PushConfig struct {
	Driver     string // log | webhook
	WebhookURL string
	// WebhookSecret, when set, signs each webhook body (see package push).
	WebhookSecret string
}

// IsProduction reports whether the API runs in production mode.
func (c Config) IsProduction() bool { return c.Env == "production" }

// Load reads configuration from the environment and validates it.
func Load() (Config, error) {
	e := &envReader{}
	c := Config{
		Env:             e.str("APP_ENV", "development"),
		HTTPAddr:        e.str("HTTP_ADDR", ":8080"),
		DatabaseURL:     e.str("DATABASE_URL", "postgres://moulballon:local-dev-password@localhost:5432/moulballon?sslmode=disable"),
		JWTSecret:       []byte(e.str("JWT_SECRET", "")),
		AccessTokenTTL:  e.duration("ACCESS_TOKEN_TTL", 15*time.Minute),
		RefreshTokenTTL: e.duration("REFRESH_TOKEN_TTL", 30*24*time.Hour),
		PublicURL:       strings.TrimRight(e.str("PUBLIC_URL", "http://localhost:8080"), "/"),
		WebURL:          strings.TrimRight(e.str("WEB_URL", "http://localhost:5173"), "/"),
		CORSOrigins:     e.list("CORS_ORIGINS", nil),
		TrustProxy:      e.bool("TRUST_PROXY", false),
		MigrateOnStart:  e.bool("MIGRATE_ON_START", false),
		WorkerEnabled:   e.bool("WORKER_ENABLED", true),
		LogLevel:        e.str("LOG_LEVEL", "info"),
		LogFormat:       e.str("LOG_FORMAT", "text"),
		Storage: StorageConfig{
			Driver:      e.str("STORAGE_DRIVER", "local"),
			LocalDir:    e.str("STORAGE_LOCAL_DIR", "./data/media"),
			S3Endpoint:  e.str("S3_ENDPOINT", ""),
			S3Region:    e.str("S3_REGION", "us-east-1"),
			S3Bucket:    e.str("S3_BUCKET", ""),
			S3AccessKey: e.str("S3_ACCESS_KEY", ""),
			S3SecretKey: e.str("S3_SECRET_KEY", ""),
			S3UseSSL:    e.bool("S3_USE_SSL", true),
			S3PublicURL: strings.TrimRight(e.str("S3_PUBLIC_URL", ""), "/"),
		},
		SMTP: SMTPConfig{
			Host:     e.str("SMTP_HOST", ""),
			Port:     e.int("SMTP_PORT", 587),
			Username: e.str("SMTP_USERNAME", ""),
			Password: e.str("SMTP_PASSWORD", ""),
			From:     e.str("SMTP_FROM", "Moul Ballon <no-reply@moulballon.local>"),
		},
		Payments: PaymentsConfig{
			Provider:      e.str("PAYMENT_PROVIDER", "none"),
			CMIClientID:   e.str("CMI_CLIENT_ID", ""),
			CMIStoreKey:   e.str("CMI_STORE_KEY", ""),
			CMIGatewayURL: e.str("CMI_GATEWAY_URL", "https://testpayment.cmi.co.ma/fim/est3Dgate"),
		},
		Push: PushConfig{
			Driver:        e.str("PUSH_DRIVER", "log"),
			WebhookURL:    e.str("PUSH_WEBHOOK_URL", ""),
			WebhookSecret: e.str("PUSH_WEBHOOK_SECRET", ""),
		},
	}
	if e.err != nil {
		return Config{}, e.err
	}
	return c, c.validate()
}

func (c *Config) validate() error {
	var errs []error
	switch c.Env {
	case "development", "test", "production":
	default:
		errs = append(errs, fmt.Errorf("APP_ENV must be development, test or production, got %q", c.Env))
	}
	if len(c.JWTSecret) == 0 {
		if c.IsProduction() {
			errs = append(errs, errors.New("JWT_SECRET is required in production"))
		} else {
			c.JWTSecret = []byte("insecure-development-secret-change-me-please")
		}
	}
	if len(c.JWTSecret) < 32 {
		errs = append(errs, errors.New("JWT_SECRET must be at least 32 bytes"))
	}
	switch c.Storage.Driver {
	case "local":
	case "s3":
		if c.Storage.S3Endpoint == "" || c.Storage.S3Bucket == "" {
			errs = append(errs, errors.New("S3_ENDPOINT and S3_BUCKET are required when STORAGE_DRIVER=s3"))
		}
	default:
		errs = append(errs, fmt.Errorf("STORAGE_DRIVER must be local or s3, got %q", c.Storage.Driver))
	}
	switch c.Payments.Provider {
	case "none":
	case "sandbox":
		if c.IsProduction() {
			errs = append(errs, errors.New("PAYMENT_PROVIDER=sandbox is not allowed in production"))
		}
	case "cmi":
		if c.Payments.CMIClientID == "" || c.Payments.CMIStoreKey == "" {
			errs = append(errs, errors.New("CMI_CLIENT_ID and CMI_STORE_KEY are required when PAYMENT_PROVIDER=cmi"))
		}
	default:
		errs = append(errs, fmt.Errorf("PAYMENT_PROVIDER must be none, sandbox or cmi, got %q", c.Payments.Provider))
	}
	switch c.Push.Driver {
	case "log":
	case "webhook":
		if c.Push.WebhookURL == "" {
			errs = append(errs, errors.New("PUSH_WEBHOOK_URL is required when PUSH_DRIVER=webhook"))
		}
	default:
		errs = append(errs, fmt.Errorf("PUSH_DRIVER must be log or webhook, got %q", c.Push.Driver))
	}
	if c.AccessTokenTTL <= 0 || c.RefreshTokenTTL <= c.AccessTokenTTL {
		errs = append(errs, errors.New("REFRESH_TOKEN_TTL must be longer than ACCESS_TOKEN_TTL"))
	}
	return errors.Join(errs...)
}

type envReader struct{ err error }

func (e *envReader) str(key, def string) string {
	if v, ok := os.LookupEnv(key); ok && strings.TrimSpace(v) != "" {
		return strings.TrimSpace(v)
	}
	return def
}

func (e *envReader) int(key string, def int) int {
	v := e.str(key, "")
	if v == "" {
		return def
	}
	n, err := strconv.Atoi(v)
	if err != nil {
		e.err = errors.Join(e.err, fmt.Errorf("%s: %w", key, err))
		return def
	}
	return n
}

func (e *envReader) bool(key string, def bool) bool {
	v := e.str(key, "")
	if v == "" {
		return def
	}
	b, err := strconv.ParseBool(v)
	if err != nil {
		e.err = errors.Join(e.err, fmt.Errorf("%s: %w", key, err))
		return def
	}
	return b
}

func (e *envReader) duration(key string, def time.Duration) time.Duration {
	v := e.str(key, "")
	if v == "" {
		return def
	}
	d, err := time.ParseDuration(v)
	if err != nil {
		e.err = errors.Join(e.err, fmt.Errorf("%s: %w", key, err))
		return def
	}
	return d
}

func (e *envReader) list(key string, def []string) []string {
	v := e.str(key, "")
	if v == "" {
		return def
	}
	var out []string
	for _, part := range strings.Split(v, ",") {
		if p := strings.TrimSpace(part); p != "" {
			out = append(out, p)
		}
	}
	return out
}
