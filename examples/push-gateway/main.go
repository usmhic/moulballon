// Command push-gateway is a minimal push gateway for Moul Ballon.
//
// The API's webhook push driver (PUSH_DRIVER=webhook) POSTs every
// notification that has registered devices to a gateway like this one. The
// gateway checks the request's signature, then hands each device token to the
// service that owns it. This example only logs the deliveries; replace
// [Logger.Deliver] with calls to FCM, APNs, Web Push or ntfy to send real
// notifications.
//
// Configuration (environment):
//
//	ADDR                 listen address (default :9000)
//	PUSH_WEBHOOK_SECRET  shared secret, the same value the API uses; when it is
//	                     empty, signatures are not checked (development only)
package main

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"
)

// SignatureHeader carries "sha256=<hex HMAC-SHA256 of the body>".
const SignatureHeader = "X-Moulballon-Signature"

// maxBody bounds the size of one notification request.
const maxBody = 1 << 20

// Notification is the JSON body the API sends.
type Notification struct {
	NotificationID string          `json:"notificationId"`
	UserID         string          `json:"userId"`
	Kind           string          `json:"kind"`   // e.g. "game.joined", see the API's domain package
	Locale         string          `json:"locale"` // fr, en, ar or es: the recipient's language
	Data           json.RawMessage `json:"data"`   // kind-specific details (game title, player name...)
	Devices        []Device        `json:"devices"`
}

// Device is one registered device of the recipient.
type Device struct {
	Platform string `json:"platform"` // ios, android or web
	Token    string `json:"token"`
}

// Deliverer sends one notification to one device.
type Deliverer interface {
	Deliver(ctx context.Context, n Notification, d Device) error
}

// Logger is a Deliverer that only logs.
type Logger struct{ Log *slog.Logger }

// Deliver logs the delivery.
func (l Logger) Deliver(ctx context.Context, n Notification, d Device) error {
	l.Log.InfoContext(ctx, "push delivered",
		"notification", n.NotificationID, "kind", n.Kind, "locale", n.Locale,
		"user", n.UserID, "platform", d.Platform, "token", d.Token, "data", string(n.Data))
	return nil
}

// Verify reports whether header is the signature of body under secret.
func Verify(secret string, body []byte, header string) bool {
	got, ok := strings.CutPrefix(header, "sha256=")
	if !ok {
		return false
	}
	sig, err := hex.DecodeString(got)
	if err != nil {
		return false
	}
	m := hmac.New(sha256.New, []byte(secret))
	m.Write(body)
	return hmac.Equal(sig, m.Sum(nil))
}

// Handler returns the gateway's HTTP handler.
func Handler(secret string, deliver Deliverer, log *slog.Logger) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	})
	mux.HandleFunc("POST /push", func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBody))
		if err != nil {
			http.Error(w, "body too large", http.StatusRequestEntityTooLarge)
			return
		}
		if secret != "" && !Verify(secret, body, r.Header.Get(SignatureHeader)) {
			log.WarnContext(r.Context(), "rejected a request with a bad signature", "remote", r.RemoteAddr)
			http.Error(w, "bad signature", http.StatusUnauthorized)
			return
		}
		var n Notification
		if err := json.Unmarshal(body, &n); err != nil {
			http.Error(w, "invalid JSON", http.StatusBadRequest)
			return
		}
		// Answer 5xx if any delivery fails: the API retries the whole job later.
		var errs []error
		for _, d := range n.Devices {
			if err := deliver.Deliver(r.Context(), n, d); err != nil {
				log.ErrorContext(r.Context(), "delivery failed", "platform", d.Platform, "err", err)
				errs = append(errs, err)
			}
		}
		if len(errs) > 0 {
			http.Error(w, errors.Join(errs...).Error(), http.StatusBadGateway)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
	return mux
}

func main() {
	log := slog.New(slog.NewTextHandler(os.Stdout, nil))
	if len(os.Args) > 1 && os.Args[1] == "healthcheck" {
		os.Exit(healthcheck())
	}
	secret := os.Getenv("PUSH_WEBHOOK_SECRET")
	if secret == "" {
		log.Warn("PUSH_WEBHOOK_SECRET is empty: accepting unsigned requests")
	}
	srv := &http.Server{
		Addr:              addr(),
		Handler:           Handler(secret, Logger{Log: log}, log),
		ReadHeaderTimeout: 5 * time.Second,
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go func() {
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdown)
	}()
	log.Info("push gateway listening", "addr", srv.Addr)
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Error("server stopped", "err", err)
		os.Exit(1)
	}
}

func addr() string {
	if a := os.Getenv("ADDR"); a != "" {
		return a
	}
	return ":9000"
}

// healthcheck probes the local /healthz endpoint (for container health checks).
func healthcheck() int {
	a := addr()
	if strings.HasPrefix(a, ":") {
		a = "127.0.0.1" + a
	}
	client := &http.Client{Timeout: 3 * time.Second}
	res, err := client.Get("http://" + a + "/healthz")
	if err != nil {
		return 1
	}
	_ = res.Body.Close()
	if res.StatusCode != http.StatusNoContent {
		return 1
	}
	return 0
}
