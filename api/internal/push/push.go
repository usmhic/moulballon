// Package push delivers notifications to user devices. The webhook driver
// forwards each notification to a push gateway you operate (for example a
// UnifiedPush/ntfy bridge or a small FCM/APNs relay), keeping the API free of
// any vendor SDK.
package push

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/usmhic/moulballon/api/internal/config"
	"github.com/usmhic/moulballon/api/internal/store"
)

// Pusher sends a notification to the recipient's devices.
type Pusher interface {
	Push(ctx context.Context, job store.PushJob) error
}

// New builds the configured pusher.
func New(cfg config.PushConfig, log *slog.Logger) Pusher {
	if cfg.Driver == "webhook" {
		return &Webhook{URL: cfg.WebhookURL, Secret: cfg.WebhookSecret, Client: &http.Client{Timeout: 10 * time.Second}}
	}
	return &Log{Log: log}
}

// Log only logs pushes (development / no push gateway).
type Log struct{ Log *slog.Logger }

// Push logs the job.
func (l *Log) Push(ctx context.Context, j store.PushJob) error {
	if len(j.Tokens) > 0 {
		l.Log.DebugContext(ctx, "push (log driver)", "user", j.UserID, "kind", j.Kind, "devices", len(j.Tokens))
	}
	return nil
}

// SignatureHeader carries the HMAC-SHA256 of the request body, as
// "sha256=<hex>", when the webhook has a secret. Gateways should recompute it
// with the same secret and reject requests that do not match.
const SignatureHeader = "X-Moulballon-Signature"

// Webhook POSTs each job as JSON to a gateway URL.
type Webhook struct {
	URL    string
	Secret string
	Client *http.Client
}

// Sign returns the signature header value for body.
func Sign(secret string, body []byte) string {
	m := hmac.New(sha256.New, []byte(secret))
	m.Write(body)
	return "sha256=" + hex.EncodeToString(m.Sum(nil))
}

type webhookDevice struct {
	Platform string `json:"platform"`
	Token    string `json:"token"`
}

type webhookPayload struct {
	NotificationID string          `json:"notificationId"`
	UserID         string          `json:"userId"`
	Kind           string          `json:"kind"`
	Locale         string          `json:"locale"`
	Data           json.RawMessage `json:"data"`
	Devices        []webhookDevice `json:"devices"`
}

// Push sends the job to the gateway. Jobs without devices are skipped.
func (w *Webhook) Push(ctx context.Context, j store.PushJob) error {
	if len(j.Tokens) == 0 {
		return nil
	}
	p := webhookPayload{NotificationID: j.NotificationID.String(), UserID: j.UserID.String(), Kind: j.Kind, Locale: j.Locale, Data: j.Data}
	for i, t := range j.Tokens {
		p.Devices = append(p.Devices, webhookDevice{Platform: j.Platforms[i], Token: t})
	}
	body, err := json.Marshal(p)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, w.URL, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	if w.Secret != "" {
		req.Header.Set(SignatureHeader, Sign(w.Secret, body))
	}
	res, err := w.Client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		return fmt.Errorf("push: gateway returned %s", res.Status)
	}
	return nil
}
