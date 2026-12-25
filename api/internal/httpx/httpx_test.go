package httpx

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

var discard = slog.New(slog.NewTextHandler(io.Discard, nil))

func TestDecode(t *testing.T) {
	type body struct {
		Name string `json:"name"`
	}
	cases := []struct {
		in       string
		ct       string
		wantCode int
	}{
		{`{"name":"x"}`, "application/json", 0},
		{`{"name":"x","extra":1}`, "application/json", 400},
		{``, "application/json", 400},
		{`{"name":"x"}{}`, "application/json", 400},
		{`{"name":"x"}`, "text/plain", 415},
		{`{"name":"` + strings.Repeat("a", 2<<20) + `"}`, "application/json", 413},
	}
	for i, c := range cases {
		r := httptest.NewRequest("POST", "/", strings.NewReader(c.in))
		r.Header.Set("Content-Type", c.ct)
		var b body
		err := Decode(r, &b)
		var he *Error
		switch {
		case c.wantCode == 0 && err != nil:
			t.Errorf("case %d: unexpected error %v", i, err)
		case c.wantCode != 0 && (!errors.As(err, &he) || he.Status != c.wantCode):
			t.Errorf("case %d: want status %d, got %v", i, c.wantCode, err)
		}
	}
}

func TestWrapRendersErrors(t *testing.T) {
	h := Wrap(discard, func(w http.ResponseWriter, r *http.Request) error {
		if r.URL.Path == "/boom" {
			return errors.New("db exploded")
		}
		return Validation(map[string]string{"email": "invalid"})
	})
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/x", nil))
	var got struct {
		Error Error `json:"error"`
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &got)
	if rec.Code != 422 || got.Error.Code != "validation_failed" || got.Error.Fields["email"] != "invalid" {
		t.Fatalf("validation render wrong: %d %s", rec.Code, rec.Body)
	}
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/boom", nil))
	if rec.Code != 500 || strings.Contains(rec.Body.String(), "exploded") {
		t.Fatalf("internal errors must be hidden: %d %s", rec.Code, rec.Body)
	}
	if Validation(nil) != nil {
		t.Fatal("no problems -> nil error")
	}
}

func TestQuery(t *testing.T) {
	r := httptest.NewRequest("GET", "/?lat=35.7&lng=x&limit=500&from=2030-01-02T10:00:00Z&format=5v5&kind=bad", nil)
	q := NewQuery(r)
	if v := q.Float("lat"); v == nil || *v != 35.7 {
		t.Error("lat")
	}
	q.Float("lng")
	if l, o := q.Page(); l != 20 || o != 0 {
		t.Error("page defaults")
	}
	if ts := q.Time("from"); ts == nil || !ts.Equal(time.Date(2030, 1, 2, 10, 0, 0, 0, time.UTC)) {
		t.Error("time")
	}
	if q.OneOf("format", "5v5", "7v7") != "5v5" || q.OneOf("kind", "a") != "" {
		t.Error("oneOf")
	}
	var he *Error
	if err := q.Err(); !errors.As(err, &he) || len(he.Fields) != 3 {
		t.Fatalf("expected 3 invalid params, got %v", err)
	}
}

func TestMiddleware(t *testing.T) {
	ok := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if RequestID(r.Context()) == "" {
			t.Error("missing request id")
		}
		w.WriteHeader(204)
	})
	h := Chain(ok, WithRequestID, Logger(discard), Recover(discard), SecurityHeaders, CORS([]string{"https://moulballon.ma"}))

	r := httptest.NewRequest("OPTIONS", "/v1/games", nil)
	r.Header.Set("Origin", "https://moulballon.ma")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, r)
	if rec.Code != 204 || rec.Header().Get("Access-Control-Allow-Origin") != "https://moulballon.ma" {
		t.Fatalf("preflight failed: %d %v", rec.Code, rec.Header())
	}
	r = httptest.NewRequest("GET", "/v1/games", nil)
	r.Header.Set("Origin", "https://evil.example")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, r)
	if rec.Header().Get("Access-Control-Allow-Origin") != "" || rec.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatal("unexpected CORS/security headers")
	}

	panicky := Chain(http.HandlerFunc(func(http.ResponseWriter, *http.Request) { panic("oops") }), Recover(discard))
	rec = httptest.NewRecorder()
	panicky.ServeHTTP(rec, httptest.NewRequest("GET", "/", nil))
	if rec.Code != 500 {
		t.Fatalf("panic not recovered: %d", rec.Code)
	}
}

func TestRateLimiterAndClientIP(t *testing.T) {
	l := NewRateLimiter(time.Hour, 2)
	// The bucket holds two tokens per key: the third call for "a" is refused,
	// while "b" has its own bucket.
	for i, want := range []bool{true, true, false} {
		if got := l.Allow("a"); got != want {
			t.Fatalf("call %d for a: got %v, want %v", i+1, got, want)
		}
	}
	if !l.Allow("b") {
		t.Fatal("a separate key must have its own bucket")
	}
	r := httptest.NewRequest("GET", "/", nil)
	r.RemoteAddr = "10.0.0.1:1234"
	r.Header.Set("X-Forwarded-For", "196.200.1.2, 10.0.0.1")
	if ClientIP(r, false) != "10.0.0.1" || ClientIP(r, true) != "196.200.1.2" {
		t.Fatal("ClientIP")
	}
}

type sqlError string

func (e sqlError) Error() string    { return "ERROR (SQLSTATE " + string(e) + ")" }
func (e sqlError) SQLState() string { return string(e) }

// A value the database cannot hold is the client's mistake, not a failure of the API.
func TestWriteErrorUnstorableValue(t *testing.T) {
	for state, want := range map[string]int{"22021": 400, "22003": 400, "42P01": 500} {
		w := httptest.NewRecorder()
		WriteError(discard, w, httptest.NewRequest("GET", "/", nil), fmt.Errorf("store: %w", sqlError(state)))
		if w.Code != want {
			t.Errorf("SQLSTATE %s: got %d, want %d", state, w.Code, want)
		}
	}
}
