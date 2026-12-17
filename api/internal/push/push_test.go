package push

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/config"
	"github.com/usmhic/moulballon/api/internal/store"
)

func job(tokens ...string) store.PushJob {
	platforms := make([]string, len(tokens))
	for i := range platforms {
		platforms[i] = "android"
	}
	return store.PushJob{
		NotificationID: uuid.New(),
		UserID:         uuid.New(),
		Kind:           "game.reminder",
		Data:           json.RawMessage(`{"title":"Five"}`),
		Locale:         "fr",
		Tokens:         tokens,
		Platforms:      platforms,
	}
}

func TestWebhookSendsSignedPayload(t *testing.T) {
	var got webhookPayload
	var signature string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		signature = r.Header.Get(SignatureHeader)
		if want := Sign("s3cret", body); signature != want {
			t.Errorf("signature = %q, want %q", signature, want)
		}
		if err := json.Unmarshal(body, &got); err != nil {
			t.Error(err)
		}
		w.WriteHeader(http.StatusAccepted)
	}))
	defer srv.Close()

	p := New(config.PushConfig{Driver: "webhook", WebhookURL: srv.URL, WebhookSecret: "s3cret"}, slog.Default())
	j := job("token-1", "token-2")
	if err := p.Push(context.Background(), j); err != nil {
		t.Fatal(err)
	}
	if got.Kind != "game.reminder" || got.Locale != "fr" || len(got.Devices) != 2 || got.Devices[1].Token != "token-2" {
		t.Fatalf("unexpected payload: %+v", got)
	}
	if got.NotificationID != j.NotificationID.String() {
		t.Fatalf("notificationId = %s", got.NotificationID)
	}
}

func TestWebhookWithoutSecretIsUnsigned(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get(SignatureHeader) != "" {
			t.Error("unexpected signature")
		}
	}))
	defer srv.Close()
	w := &Webhook{URL: srv.URL, Client: srv.Client()}
	if err := w.Push(context.Background(), job("t")); err != nil {
		t.Fatal(err)
	}
}

func TestWebhookReportsGatewayErrors(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusBadGateway)
	}))
	defer srv.Close()
	w := &Webhook{URL: srv.URL, Client: srv.Client()}
	if err := w.Push(context.Background(), job("t")); err == nil {
		t.Fatal("expected an error")
	}
}

func TestWebhookSkipsUsersWithoutDevices(t *testing.T) {
	w := &Webhook{URL: "http://127.0.0.1:1", Client: http.DefaultClient}
	if err := w.Push(context.Background(), job()); err != nil {
		t.Fatal(err)
	}
}
