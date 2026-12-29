package api

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"regexp"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"

	"github.com/usmhic/moulballon/api/internal/config"
	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/mail"
	"github.com/usmhic/moulballon/api/internal/payments"
	"github.com/usmhic/moulballon/api/internal/storage"
	"github.com/usmhic/moulballon/api/internal/store"
	"github.com/usmhic/moulballon/api/migrations"
)

// Integration tests run against a real PostgreSQL database named by
// TEST_DATABASE_URL. Its public schema is dropped and recreated.
var testPool *pgxpool.Pool

func TestMain(m *testing.M) {
	if dsn := os.Getenv("TEST_DATABASE_URL"); dsn != "" {
		ctx := context.Background()
		pool, err := pgxpool.New(ctx, dsn)
		if err == nil {
			_, err = pool.Exec(ctx, `DROP SCHEMA public CASCADE; CREATE SCHEMA public;`)
		}
		if err == nil {
			db := stdlib.OpenDBFromPool(pool)
			err = migrations.Run(ctx, db, "up")
			db.Close()
		}
		if err != nil {
			fmt.Fprintln(os.Stderr, "test database:", err)
			os.Exit(1)
		}
		testPool = pool
	}
	os.Exit(m.Run())
}

type fakeMail struct {
	mu   sync.Mutex
	sent []mail.Message
}

func (f *fakeMail) Send(_ context.Context, m mail.Message) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.sent = append(f.sent, m)
	return nil
}

func (f *fakeMail) last() mail.Message {
	f.mu.Lock()
	defer f.mu.Unlock()
	if len(f.sent) == 0 {
		return mail.Message{}
	}
	return f.sent[len(f.sent)-1]
}

type harness struct {
	t    *testing.T
	srv  *Server
	http *httptest.Server
	mail *fakeMail
}

func newHarness(t *testing.T) *harness {
	t.Helper()
	if testPool == nil {
		t.Skip("TEST_DATABASE_URL not set")
	}
	cfg := config.Config{
		Env: "test", JWTSecret: []byte("test-secret-test-secret-test-secret!"),
		AccessTokenTTL: 15 * time.Minute, RefreshTokenTTL: 24 * time.Hour,
		PublicURL: "http://api.test", WebURL: "http://web.test",
		Payments: config.PaymentsConfig{Provider: "sandbox"},
	}
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	fm := &fakeMail{}
	srv := New(Deps{
		Config: cfg, Log: log, Store: store.New(testPool),
		Storage:  &storage.Local{Dir: t.TempDir(), BaseURL: "http://api.test/media"},
		Mail:     fm,
		Payments: payments.New(cfg.Payments, cfg.PublicURL, cfg.JWTSecret),
	})
	srv.bg = func(fn func(context.Context)) { fn(context.Background()) } // deterministic
	srv.limiter = nil
	hs := httptest.NewServer(srv.Handler())
	t.Cleanup(hs.Close)
	return &harness{t: t, srv: srv, http: hs, mail: fm}
}

type resp struct {
	Status int
	Body   map[string]any
	List   []any
	Raw    []byte
	Header http.Header
}

func (r resp) str(path ...string) string {
	v := r.get(path...)
	if v == nil {
		return ""
	}
	return fmt.Sprint(v)
}

func (r resp) get(path ...string) any {
	var cur any = r.Body
	for _, p := range path {
		m, ok := cur.(map[string]any)
		if !ok {
			return nil
		}
		cur = m[p]
	}
	return cur
}

func (r resp) items() []any {
	if r.List != nil {
		return r.List
	}
	items, _ := r.Body["items"].([]any)
	return items
}

func (h *harness) do(method, path, token string, body any) resp {
	h.t.Helper()
	var rd io.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			h.t.Fatal(err)
		}
		rd = bytes.NewReader(b)
	}
	req, _ := http.NewRequest(method, h.http.URL+path, rd)
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	return h.send(req)
}

func (h *harness) send(req *http.Request) resp {
	h.t.Helper()
	client := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := client.Do(req)
	if err != nil {
		h.t.Fatal(err)
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(res.Body)
	out := resp{Status: res.StatusCode, Raw: raw, Header: res.Header}
	if strings.HasPrefix(res.Header.Get("Content-Type"), "application/json") && len(raw) > 0 {
		var v any
		if err := json.Unmarshal(raw, &v); err != nil {
			h.t.Fatalf("invalid JSON: %v: %s", err, raw)
		}
		switch x := v.(type) {
		case map[string]any:
			out.Body = x
		case []any:
			out.List = x
		}
	}
	return out
}

func (h *harness) expect(r resp, status int) resp {
	h.t.Helper()
	if r.Status != status {
		h.t.Fatalf("expected %d, got %d: %s", status, r.Status, r.Raw)
	}
	return r
}

type account struct {
	ID, Token, Refresh, Email string
}

func (h *harness) register(role string) account {
	h.t.Helper()
	email := fmt.Sprintf("%s-%s@example.test", role, uuid.NewString()[:8])
	r := h.expect(h.do("POST", "/v1/auth/register", "", map[string]any{
		"email": email, "password": "correct horse", "displayName": "Test " + role, "role": role, "cityId": "tangier",
	}), 201)
	return account{ID: r.str("user", "id"), Token: r.str("accessToken"), Refresh: r.str("refreshToken"), Email: email}
}

// makeAdmin promotes an account and returns a fresh token carrying the role.
func (h *harness) makeAdmin(a account) account {
	h.t.Helper()
	if _, err := testPool.Exec(context.Background(), `UPDATE users SET role = 'admin' WHERE id = $1`, a.ID); err != nil {
		h.t.Fatal(err)
	}
	r := h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": a.Email, "password": "correct horse"}), 200)
	a.Token = r.str("accessToken")
	return a
}

// venueWithPitch creates a published venue with one 5v5 pitch open 08:00–23:00.
func (h *harness) venueWithPitch(owner account) (venueID, pitchID string) {
	h.t.Helper()
	v := h.expect(h.do("POST", "/v1/venues", owner.Token, map[string]any{
		"name": "Test Arena", "address": "1 Rue du Test, Tanger", "cityId": "tangier", "lat": 35.77, "lng": -5.80,
		"amenities": []string{"parking", "lighting"},
	}), 201)
	venueID = v.str("id")
	h.expect(h.do("PATCH", "/v1/venues/"+venueID, owner.Token, map[string]any{"status": "published"}), 422)
	p := h.expect(h.do("POST", "/v1/venues/"+venueID+"/pitches", owner.Token, map[string]any{
		"name": "Terrain 1", "format": "5v5", "surface": "artificial_turf", "pricePerHourCents": 30000, "slotMinutes": 60,
	}), 201)
	pitchID = p.str("id")
	var hours []map[string]any
	for wd := range 7 {
		hours = append(hours, map[string]any{"weekday": wd, "opensAt": "08:00", "closesAt": "23:00"})
	}
	h.expect(h.do("PUT", "/v1/venues/"+venueID+"/hours", owner.Token, map[string]any{"hours": hours}), 200)
	h.expect(h.do("PATCH", "/v1/venues/"+venueID, owner.Token, map[string]any{"status": "published"}), 200)
	return venueID, pitchID
}

// slot returns a start time days ahead at hour:00 in Casablanca time.
func slot(days, hour int) time.Time {
	loc, _ := time.LoadLocation(domain.DefaultTimezone)
	n := time.Now().In(loc)
	return time.Date(n.Year(), n.Month(), n.Day()+days, hour, 0, 0, 0, loc)
}

func (h *harness) notificationKinds(a account) []string {
	h.t.Helper()
	r := h.expect(h.do("GET", "/v1/notifications", a.Token, nil), 200)
	var kinds []string
	for _, it := range r.items() {
		kinds = append(kinds, fmt.Sprint(it.(map[string]any)["kind"]))
	}
	return kinds
}

func contains(list []string, v string) bool {
	for _, x := range list {
		if x == v {
			return true
		}
	}
	return false
}

// ---------------------------------------------------------------------------

func TestAuthFlow(t *testing.T) {
	h := newHarness(t)
	a := h.register("player")

	h.expect(h.do("POST", "/v1/auth/register", "", map[string]any{
		"email": a.Email, "password": "another one", "displayName": "Dup",
	}), 409)
	bad := h.expect(h.do("POST", "/v1/auth/register", "", map[string]any{
		"email": "nope", "password": "short", "displayName": "x", "role": "admin",
	}), 422)
	for _, f := range []string{"email", "password", "displayName", "role"} {
		if bad.get("error", "fields", f) == nil {
			t.Errorf("expected validation error on %s: %s", f, bad.Raw)
		}
	}
	h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": a.Email, "password": "wrong password"}), 401)
	h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": strings.ToUpper(a.Email), "password": "correct horse"}), 200)

	me := h.expect(h.do("GET", "/v1/me", a.Token, nil), 200)
	if me.str("email") != a.Email || me.get("passwordHash") != nil {
		t.Fatalf("unexpected /me: %s", me.Raw)
	}
	h.expect(h.do("GET", "/v1/me", "", nil), 401)
	h.expect(h.do("GET", "/v1/me", "garbage", nil), 401)

	up := h.expect(h.do("PATCH", "/v1/me", a.Token, map[string]any{
		"positions": []string{"forward", "forward", "midfielder"}, "skillLevel": "advanced", "bio": "Box-to-box", "locale": "ar",
	}), 200)
	if got := up.get("positions").([]any); len(got) != 2 {
		t.Errorf("positions not deduplicated: %v", got)
	}
	h.expect(h.do("PATCH", "/v1/me", a.Token, map[string]any{"role": "admin"}), 422)

	// Refresh rotation and reuse detection.
	r1 := h.expect(h.do("POST", "/v1/auth/refresh", "", map[string]any{"refreshToken": a.Refresh}), 200)
	// A retry right after rotation is refused but does not end the session...
	h.expect(h.do("POST", "/v1/auth/refresh", "", map[string]any{"refreshToken": a.Refresh}), 401)
	r2 := h.expect(h.do("POST", "/v1/auth/refresh", "", map[string]any{"refreshToken": r1.str("refreshToken")}), 200)
	// ...while replaying an old token later revokes the whole family.
	store.RefreshReuseGrace = 0
	defer func() { store.RefreshReuseGrace = 30 * time.Second }()
	h.expect(h.do("POST", "/v1/auth/refresh", "", map[string]any{"refreshToken": a.Refresh}), 401)
	h.expect(h.do("POST", "/v1/auth/refresh", "", map[string]any{"refreshToken": r2.str("refreshToken")}), 401)

	// Password reset through the e-mailed link.
	h.expect(h.do("POST", "/v1/auth/password/forgot", "", map[string]any{"email": a.Email}), 204)
	m := regexp.MustCompile(`token=([A-Za-z0-9_-]+)`).FindStringSubmatch(h.mail.last().Text)
	if m == nil {
		t.Fatalf("no reset link in e-mail: %q", h.mail.last().Text)
	}
	h.expect(h.do("POST", "/v1/auth/password/reset", "", map[string]any{"token": m[1], "password": "brand new pass"}), 204)
	h.expect(h.do("POST", "/v1/auth/password/reset", "", map[string]any{"token": m[1], "password": "brand new pass"}), 422)
	login := h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": a.Email, "password": "brand new pass"}), 200)
	h.expect(h.do("POST", "/v1/auth/logout", "", map[string]any{"refreshToken": login.str("refreshToken")}), 204)
	h.expect(h.do("POST", "/v1/auth/refresh", "", map[string]any{"refreshToken": login.str("refreshToken")}), 401)
	h.expect(h.do("POST", "/v1/auth/password/forgot", "", map[string]any{"email": "nobody@example.test"}), 204)
}

func TestVenueAndBooking(t *testing.T) {
	h := newHarness(t)
	owner := h.register("owner")
	player := h.register("player")
	other := h.register("player")

	h.expect(h.do("POST", "/v1/venues", player.Token, map[string]any{"name": "Nope"}), 403)
	venueID, pitchID := h.venueWithPitch(owner)

	near := h.expect(h.do("GET", "/v1/venues?lat=35.771&lng=-5.801&radiusKm=2", "", nil), 200)
	found := false
	for _, it := range near.items() {
		v := it.(map[string]any)
		if v["id"] == venueID {
			found = true
			if v["distanceKm"] == nil || v["minPriceCents"].(float64) != 30000 {
				t.Errorf("venue summary incomplete: %v", v)
			}
		}
	}
	if !found {
		t.Fatalf("venue not found nearby: %s", near.Raw)
	}
	h.expect(h.do("GET", "/v1/venues?lat=35.77", "", nil), 400)
	detail := h.expect(h.do("GET", "/v1/venues/"+venueID, "", nil), 200)
	if len(detail.get("pitches").([]any)) != 1 || len(detail.get("hours").([]any)) != 7 {
		t.Fatalf("venue detail: %s", detail.Raw)
	}

	start := slot(2, 10)
	date := start.Format(time.DateOnly)
	av := h.expect(h.do("GET", "/v1/pitches/"+pitchID+"/availability?date="+date, "", nil), 200)
	if n := len(av.get("slots").([]any)); n != 15 {
		t.Fatalf("expected 15 one-hour slots between 08:00 and 23:00, got %d", n)
	}

	b := h.expect(h.do("POST", "/v1/bookings", player.Token, map[string]any{
		"pitchId": pitchID, "startsAt": start, "durationMinutes": 60,
	}), 201)
	if b.str("status") != "confirmed" || b.get("priceCents").(float64) != 30000 {
		t.Fatalf("unexpected booking: %s", b.Raw)
	}
	bookingID := b.str("id")
	clash := h.expect(h.do("POST", "/v1/bookings", other.Token, map[string]any{
		"pitchId": pitchID, "startsAt": start.Add(-30 * time.Minute), "durationMinutes": 60,
	}), 422) // not on a slot boundary
	if clash.str("error", "code") != "invalid_slot" {
		t.Errorf("expected invalid_slot: %s", clash.Raw)
	}
	taken := h.expect(h.do("POST", "/v1/bookings", other.Token, map[string]any{"pitchId": pitchID, "startsAt": start}), 409)
	if taken.str("error", "code") != "slot_taken" {
		t.Errorf("expected slot_taken: %s", taken.Raw)
	}
	h.expect(h.do("POST", "/v1/bookings", other.Token, map[string]any{"pitchId": pitchID, "startsAt": slot(2, 6)}), 422)

	av = h.do("GET", "/v1/pitches/"+pitchID+"/availability?date="+date, "", nil)
	for _, s := range av.get("slots").([]any) {
		sl := s.(map[string]any)
		ts, _ := time.Parse(time.RFC3339, sl["startsAt"].(string))
		if ts.Equal(start) && sl["available"] != false {
			t.Error("booked slot still shown as available")
		}
	}

	h.expect(h.do("GET", "/v1/bookings/"+bookingID, other.Token, nil), 404)
	ob := h.expect(h.do("GET", "/v1/owner/bookings", owner.Token, nil), 200)
	if len(ob.items()) != 1 {
		t.Fatalf("owner should see one booking: %s", ob.Raw)
	}
	if !contains(h.notificationKinds(owner), domain.NotifyBookingCreated) {
		t.Error("owner was not notified of the booking")
	}
	sum := h.expect(h.do("GET", "/v1/owner/summary", owner.Token, nil), 200)
	if sum.get("upcomingBookings").(float64) != 1 {
		t.Errorf("summary: %s", sum.Raw)
	}

	// Closures cannot overlap bookings but block new ones.
	h.expect(h.do("POST", "/v1/pitches/"+pitchID+"/closures", owner.Token, map[string]any{
		"startsAt": start, "endsAt": start.Add(time.Hour), "reason": "maintenance",
	}), 409)
	h.expect(h.do("POST", "/v1/pitches/"+pitchID+"/closures", owner.Token, map[string]any{
		"startsAt": start.Add(2 * time.Hour), "endsAt": start.Add(4 * time.Hour), "reason": "tournament",
	}), 201)
	h.expect(h.do("POST", "/v1/bookings", other.Token, map[string]any{"pitchId": pitchID, "startsAt": start.Add(3 * time.Hour)}), 409)

	c := h.expect(h.do("POST", "/v1/bookings/"+bookingID+"/cancel", player.Token, map[string]any{"reason": "injury"}), 200)
	if c.str("status") != "cancelled" {
		t.Fatalf("not cancelled: %s", c.Raw)
	}
	h.expect(h.do("POST", "/v1/bookings/"+bookingID+"/cancel", player.Token, nil), 409)
	h.expect(h.do("POST", "/v1/bookings", other.Token, map[string]any{"pitchId": pitchID, "startsAt": start}), 201)
	if !contains(h.notificationKinds(owner), domain.NotifyBookingCancelled) {
		t.Error("owner was not notified of the cancellation")
	}
	h.expect(h.do("DELETE", "/v1/pitches/"+pitchID, owner.Token, nil), 409)

	// What is coming starts with the soonest, the past with the latest.
	later := start.Add(time.Hour)
	h.expect(h.do("POST", "/v1/bookings", other.Token, map[string]any{"pitchId": pitchID, "startsAt": later}), 201)
	first := func(query string) string {
		t.Helper()
		page := h.expect(h.do("GET", "/v1/owner/bookings?"+query, owner.Token, nil), 200)
		return page.items()[0].(map[string]any)["startsAt"].(string)
	}
	if got := first("from=" + start.Format(time.RFC3339)); got != start.Format(time.RFC3339) {
		t.Errorf("the soonest booking should come first, not %s", got)
	}
	if got := first("to=" + later.Add(time.Hour).Format(time.RFC3339)); got != later.Format(time.RFC3339) {
		t.Errorf("the latest past booking should come first, not %s", got)
	}

	mine := h.expect(h.do("GET", "/v1/me/bookings", player.Token, nil), 200)
	if len(mine.items()) != 1 {
		t.Errorf("my bookings: %s", mine.Raw)
	}
}

func TestOnlinePaymentSandbox(t *testing.T) {
	h := newHarness(t)
	owner := h.register("owner")
	player := h.register("player")
	_, pitchID := h.venueWithPitch(owner)

	b := h.expect(h.do("POST", "/v1/bookings", player.Token, map[string]any{
		"pitchId": pitchID, "startsAt": slot(3, 18), "paymentMethod": "online",
	}), 201)
	if b.str("status") != "pending_payment" {
		t.Fatalf("expected pending payment: %s", b.Raw)
	}
	if contains(h.notificationKinds(owner), domain.NotifyBookingCreated) {
		t.Error("owner notified before payment")
	}
	co := h.expect(h.do("POST", "/v1/bookings/"+b.str("id")+"/checkout", player.Token, nil), 200)
	again := h.expect(h.do("POST", "/v1/bookings/"+b.str("id")+"/checkout", player.Token, nil), 200)
	if co.str("paymentId") != again.str("paymentId") {
		t.Error("checkout should reuse the pending payment")
	}
	u, _ := url.Parse(co.str("url"))
	page := h.send(mustReq("GET", h.http.URL+u.RequestURI(), nil))
	if page.Status != 200 || !bytes.Contains(page.Raw, []byte("Approve test payment")) {
		t.Fatalf("checkout page: %d %s", page.Status, page.Raw)
	}
	if !strings.Contains(page.Header.Get("Content-Security-Policy"), "nonce-") {
		t.Error("checkout page lacks a nonce-based CSP")
	}
	tampered := h.send(mustReq("GET", h.http.URL+strings.Replace(u.RequestURI(), "sig=", "sig=x", 1), nil))
	if tampered.Status != 403 {
		t.Errorf("tampered link accepted: %d", tampered.Status)
	}

	form := url.Values{}
	for _, m := range regexp.MustCompile(`name="([^"]+)" value="([^"]*)"`).FindAllStringSubmatch(string(page.Raw), -1) {
		form.Set(m[1], htmlUnescape(m[2]))
	}
	form.Set("outcome", "approve")
	req := mustReq("POST", h.http.URL+"/v1/payments/sandbox/complete", strings.NewReader(form.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	done := h.send(req)
	if done.Status != 303 || !strings.HasSuffix(done.Header.Get("Location"), "?payment=success") {
		t.Fatalf("sandbox completion: %d %s", done.Status, done.Header.Get("Location"))
	}
	got := h.expect(h.do("GET", "/v1/bookings/"+b.str("id"), player.Token, nil), 200)
	if got.str("status") != "confirmed" {
		t.Fatalf("booking not confirmed after payment: %s", got.Raw)
	}
	// Replaying the callback is harmless.
	req = mustReq("POST", h.http.URL+"/v1/payments/sandbox/complete", strings.NewReader(form.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	h.send(req)
	if !contains(h.notificationKinds(player), domain.NotifyBookingConfirmed) {
		t.Error("player not told the booking is confirmed")
	}
	forged := url.Values{"oid": {form.Get("oid")}, "exp": {form.Get("exp")}, "sig": {"forged"}, "outcome": {"approve"}}
	req = mustReq("POST", h.http.URL+"/v1/payments/sandbox/complete", strings.NewReader(forged.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	if r := h.send(req); r.Status != 400 {
		t.Errorf("forged callback: %d", r.Status)
	}
}

func TestPayingFromTheMobileApp(t *testing.T) {
	h := newHarness(t)
	owner, player := h.register("owner"), h.register("player")
	_, pitchID := h.venueWithPitch(owner)
	b := h.expect(h.do("POST", "/v1/bookings", player.Token, map[string]any{
		"pitchId": pitchID, "startsAt": slot(2, 19), "paymentMethod": "online",
	}), 201)
	co := h.expect(h.do("POST", "/v1/bookings/"+b.str("id")+"/checkout?app=true", player.Token, nil), 200)
	page := h.do("GET", strings.TrimPrefix(co.str("url"), "http://api.test"), "", nil)
	if csp := page.Header.Get("Content-Security-Policy"); !strings.Contains(csp, "moulballon:") {
		t.Errorf("the form may not lead back to the app: %s", csp)
	}
	action := regexp.MustCompile(`action="http://api.test([^"]+)"`).FindStringSubmatch(string(page.Raw))
	if action == nil {
		t.Fatalf("no form on the checkout page: %s", page.Raw)
	}
	form := url.Values{"outcome": {"approve"}}
	for _, m := range regexp.MustCompile(`name="([^"]+)" value="([^"]*)"`).FindAllStringSubmatch(string(page.Raw), -1) {
		if m[1] != "outcome" {
			form.Set(m[1], htmlUnescape(m[2]))
		}
	}
	req := mustReq("POST", h.http.URL+htmlUnescape(action[1]), strings.NewReader(form.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	want := "moulballon://bookings/" + b.str("id") + "?payment=success"
	if got := h.send(req).Header.Get("Location"); got != want {
		t.Errorf("after paying: %q, want %q", got, want)
	}
	// Gateways come back through a page of the API, by link or by form.
	for _, method := range []string{"GET", "POST"} {
		r := h.do(method, "/v1/payments/return/"+b.str("id")+"?payment=failed", "", nil)
		if got := r.Header.Get("Location"); r.Status != 303 || got != "moulballon://bookings/"+b.str("id")+"?payment=failed" {
			t.Errorf("%s return: %d %q", method, r.Status, got)
		}
	}
}

func htmlUnescape(s string) string {
	return strings.NewReplacer("&amp;", "&", "&#43;", "+", "&#34;", `"`, "&#39;", "'", "&lt;", "<", "&gt;", ">").Replace(s)
}

func mustReq(method, u string, body io.Reader) *http.Request {
	r, err := http.NewRequest(method, u, body)
	if err != nil {
		panic(err)
	}
	return r
}

func TestGames(t *testing.T) {
	h := newHarness(t)
	org := h.register("player")
	p2 := h.register("player")
	p3 := h.register("player")

	g := h.expect(h.do("POST", "/v1/games", org.Token, map[string]any{
		"title": "Friday 5v5", "startsAt": slot(1, 20), "format": "5v5", "skillLevel": "intermediate", "maxPlayers": 2,
		"cityId": "tangier", "lat": 35.76, "lng": -5.83, "locationName": "Merkala beach",
	}), 201)
	gameID := g.str("id")
	if g.get("playersCount").(float64) != 1 || g.str("myStatus") != "joined" {
		t.Fatalf("organizer should be joined: %s", g.Raw)
	}
	j := h.expect(h.do("POST", "/v1/games/"+gameID+"/join", p2.Token, nil), 200)
	if j.str("myStatus") != "joined" {
		t.Fatalf("p2: %s", j.Raw)
	}
	h.expect(h.do("POST", "/v1/games/"+gameID+"/join", p2.Token, nil), 409)
	w := h.expect(h.do("POST", "/v1/games/"+gameID+"/join", p3.Token, nil), 200)
	if w.str("myStatus") != "waitlisted" {
		t.Fatalf("p3 should be waitlisted: %s", w.Raw)
	}
	h.expect(h.do("POST", "/v1/games/"+gameID+"/leave", org.Token, nil), 409)
	h.expect(h.do("POST", "/v1/games/"+gameID+"/leave", p2.Token, nil), 204)
	after := h.expect(h.do("GET", "/v1/games/"+gameID, p3.Token, nil), 200)
	if after.str("myStatus") != "joined" {
		t.Fatalf("p3 should have been promoted: %s", after.Raw)
	}
	if !contains(h.notificationKinds(p3), domain.NotifyGamePromoted) {
		t.Error("p3 not notified of promotion")
	}
	if !contains(h.notificationKinds(org), domain.NotifyGameJoined) {
		t.Error("organizer not notified of joins")
	}
	h.expect(h.do("PATCH", "/v1/games/"+gameID, org.Token, map[string]any{"maxPlayers": 1}), 422)
	h.expect(h.do("PATCH", "/v1/games/"+gameID, p3.Token, map[string]any{"title": "Hijack"}), 403)
	h.expect(h.do("PATCH", "/v1/games/"+gameID, org.Token, map[string]any{"title": "Friday 5v5 (updated)", "maxPlayers": 10}), 200)

	list := h.expect(h.do("GET", "/v1/games?cityId=tangier&lat=35.76&lng=-5.83", "", nil), 200)
	found := false
	for _, it := range list.items() {
		found = found || it.(map[string]any)["id"] == gameID
	}
	if !found {
		t.Fatalf("public game missing from search: %s", list.Raw)
	}

	priv := h.expect(h.do("POST", "/v1/games", org.Token, map[string]any{
		"title": "Private kickabout", "startsAt": slot(2, 19), "format": "6v6", "visibility": "private",
		"cityId": "tangier", "lat": 35.76, "lng": -5.83, "locationName": "Secret pitch", "invite": []string{p2.ID},
	}), 201)
	privID := priv.str("id")
	h.expect(h.do("GET", "/v1/games/"+privID, p3.Token, nil), 404)
	h.expect(h.do("GET", "/v1/games/"+privID, "", nil), 404)
	h.expect(h.do("POST", "/v1/games/"+privID+"/join", p3.Token, nil), 404)
	inv := h.expect(h.do("GET", "/v1/games/"+privID, p2.Token, nil), 200)
	if inv.str("myStatus") != "invited" {
		t.Fatalf("p2 should be invited: %s", inv.Raw)
	}
	h.expect(h.do("POST", "/v1/games/"+privID+"/join", p2.Token, nil), 200)

	mine := h.expect(h.do("GET", "/v1/me/games", p2.Token, nil), 200)
	if len(mine.items()) != 1 {
		t.Errorf("p2 games: %s", mine.Raw)
	}
	h.expect(h.do("POST", "/v1/games/"+gameID+"/cancel", org.Token, nil), 204)
	h.expect(h.do("POST", "/v1/games/"+gameID+"/join", p2.Token, nil), 409)
	if !contains(h.notificationKinds(p3), domain.NotifyGameCancelled) {
		t.Error("participants not told about the cancellation")
	}
}

func TestGameFromBooking(t *testing.T) {
	h := newHarness(t)
	owner := h.register("owner")
	player := h.register("player")
	venueID, pitchID := h.venueWithPitch(owner)
	start := slot(4, 21)
	b := h.expect(h.do("POST", "/v1/bookings", player.Token, map[string]any{"pitchId": pitchID, "startsAt": start}), 201)
	g := h.expect(h.do("POST", "/v1/games", player.Token, map[string]any{
		"title": "Booked game", "bookingId": b.str("id"), "pricePerPlayerCents": 3000,
	}), 201)
	if g.str("venueId") != venueID || g.str("format") != "5v5" || g.get("maxPlayers").(float64) != 10 {
		t.Fatalf("game should inherit the booking: %s", g.Raw)
	}
	other := h.register("player")
	h.expect(h.do("POST", "/v1/games", other.Token, map[string]any{"title": "Stolen", "bookingId": b.str("id")}), 422)
}

func TestGroups(t *testing.T) {
	h := newHarness(t)
	owner := h.register("player")
	friend := h.register("player")
	stranger := h.register("player")

	g := h.expect(h.do("POST", "/v1/groups", owner.Token, map[string]any{"name": "Les Lions", "cityId": "tangier"}), 201)
	groupID, code := g.str("id"), g.str("inviteCode")
	if code == "" || g.str("myRole") != "owner" {
		t.Fatalf("group: %s", g.Raw)
	}
	h.expect(h.do("GET", "/v1/groups/"+groupID, stranger.Token, nil), 404)
	preview := h.expect(h.do("GET", "/v1/invites/"+strings.ToLower(code), friend.Token, nil), 200)
	if preview.get("inviteCode") != nil {
		t.Error("invite code leaked to non-member")
	}
	h.expect(h.do("POST", "/v1/invites/"+code+"/join", friend.Token, nil), 200)
	h.expect(h.do("POST", "/v1/invites/"+code+"/join", friend.Token, nil), 409)
	if !contains(h.notificationKinds(owner), domain.NotifyGroupJoined) {
		t.Error("owner not told about new member")
	}

	inv := h.expect(h.do("POST", "/v1/groups/"+groupID+"/invitations", owner.Token, map[string]any{"userId": stranger.ID}), 201)
	h.expect(h.do("POST", "/v1/groups/"+groupID+"/invitations", owner.Token, map[string]any{"userId": stranger.ID}), 409)
	h.expect(h.do("POST", "/v1/groups/"+groupID+"/invitations", friend.Token, map[string]any{"userId": stranger.ID}), 403)
	pending := h.expect(h.do("GET", "/v1/me/invitations", stranger.Token, nil), 200)
	if len(pending.List) != 1 {
		t.Fatalf("pending invitations: %s", pending.Raw)
	}
	h.expect(h.do("POST", "/v1/invitations/"+inv.str("id")+"/accept", stranger.Token, nil), 200)
	members := h.expect(h.do("GET", "/v1/groups/"+groupID+"/members", friend.Token, nil), 200)
	if len(members.List) != 3 {
		t.Fatalf("members: %s", members.Raw)
	}

	h.expect(h.do("POST", "/v1/groups/"+groupID+"/schedules", friend.Token, map[string]any{}), 403)
	sc := h.expect(h.do("POST", "/v1/groups/"+groupID+"/schedules", owner.Token, map[string]any{
		"title": "Tuesday night", "weekday": 2, "startTime": "21:00", "format": "5v5",
		"cityId": "tangier", "lat": 35.76, "lng": -5.83, "locationName": "Usual spot",
	}), 201)
	if sc.str("startTime") != "21:00" {
		t.Fatalf("schedule: %s", sc.Raw)
	}
	games := h.expect(h.do("GET", "/v1/groups/"+groupID+"/games", friend.Token, nil), 200)
	if n := len(games.List); n < 1 || n > 3 {
		t.Fatalf("expected the next two weeks of games, got %d: %s", n, games.Raw)
	}
	gameID := games.List[0].(map[string]any)["id"].(string)
	h.expect(h.do("GET", "/v1/games/"+gameID, stranger.Token, nil), 200)
	h.expect(h.do("POST", "/v1/games/"+gameID+"/join", friend.Token, nil), 200)
	if !contains(h.notificationKinds(friend), domain.NotifyGroupGameScheduled) {
		t.Error("members not told about scheduled games")
	}

	h.expect(h.do("PATCH", "/v1/groups/"+groupID+"/members/"+friend.ID, owner.Token, map[string]any{"role": "admin"}), 204)
	h.expect(h.do("DELETE", "/v1/groups/"+groupID+"/members/"+stranger.ID, friend.Token, nil), 204)
	h.expect(h.do("DELETE", "/v1/groups/"+groupID+"/members/"+owner.ID, friend.Token, nil), 403)
	h.expect(h.do("DELETE", "/v1/groups/"+groupID+"/members/"+owner.ID, owner.Token, nil), 409)
	h.expect(h.do("DELETE", "/v1/groups/"+groupID, friend.Token, nil), 403)
	h.expect(h.do("DELETE", "/v1/groups/"+groupID, owner.Token, nil), 204)
}

func TestSocial(t *testing.T) {
	h := newHarness(t)
	a := h.register("player")
	b := h.register("player")

	req := h.expect(h.do("POST", "/v1/connections", a.Token, map[string]any{"userId": b.ID}), 201)
	h.expect(h.do("POST", "/v1/connections", a.Token, map[string]any{"userId": b.ID}), 200)
	h.expect(h.do("POST", "/v1/connections", a.Token, map[string]any{"userId": a.ID}), 422)
	if !contains(h.notificationKinds(b), domain.NotifyConnectionRequest) {
		t.Error("addressee not notified")
	}
	h.expect(h.do("POST", "/v1/connections/"+req.str("id")+"/accept", a.Token, nil), 404)
	h.expect(h.do("POST", "/v1/connections/"+req.str("id")+"/accept", b.Token, nil), 204)

	h.expect(h.do("PUT", "/v1/players/"+b.ID+"/endorsements/passing", a.Token, nil), 204)
	h.expect(h.do("PUT", "/v1/players/"+b.ID+"/endorsements/passing", a.Token, nil), 204)
	h.expect(h.do("PUT", "/v1/players/"+b.ID+"/endorsements/juggling", a.Token, nil), 404)
	h.expect(h.do("PUT", "/v1/players/"+a.ID+"/endorsements/passing", a.Token, nil), 422)
	prof := h.expect(h.do("GET", "/v1/players/"+b.ID, a.Token, nil), 200)
	end := prof.get("endorsements").([]any)
	if len(end) != 1 || end[0].(map[string]any)["count"].(float64) != 1 || end[0].(map[string]any)["endorsedByMe"] != true {
		t.Fatalf("endorsements: %s", prof.Raw)
	}
	if prof.str("connection", "status") != "accepted" || prof.get("connectionsCount").(float64) != 1 {
		t.Fatalf("connection state: %s", prof.Raw)
	}
	if prof.get("email") != nil {
		t.Error("public profile leaks e-mail")
	}
	h.expect(h.do("GET", "/v1/players?q=Test", "", nil), 200)
	conns := h.expect(h.do("GET", "/v1/connections", b.Token, nil), 200)
	if len(conns.List) != 1 {
		t.Fatalf("connections: %s", conns.Raw)
	}
	h.expect(h.do("DELETE", "/v1/connections/"+req.str("id"), b.Token, nil), 204)

	count := h.expect(h.do("GET", "/v1/notifications/unread-count", b.Token, nil), 200)
	if count.get("count").(float64) < 2 {
		t.Errorf("unread: %s", count.Raw)
	}
	h.expect(h.do("POST", "/v1/notifications/read", b.Token, nil), 204)
	count = h.expect(h.do("GET", "/v1/notifications/unread-count", b.Token, nil), 200)
	if count.get("count").(float64) != 0 {
		t.Errorf("unread after read-all: %s", count.Raw)
	}
}

func TestAdminAndAccounts(t *testing.T) {
	h := newHarness(t)
	admin := h.makeAdmin(h.register("player"))
	owner := h.register("owner")
	player := h.register("player")
	venueID, _ := h.venueWithPitch(owner)

	h.expect(h.do("GET", "/v1/admin/stats", player.Token, nil), 403)
	h.expect(h.do("GET", "/v1/admin/stats", admin.Token, nil), 200)
	h.expect(h.do("PATCH", "/v1/admin/venues/"+venueID, admin.Token, map[string]any{"status": "suspended"}), 200)
	h.expect(h.do("GET", "/v1/venues/"+venueID, player.Token, nil), 404)
	h.expect(h.do("GET", "/v1/venues/"+venueID, owner.Token, nil), 200)
	h.expect(h.do("PATCH", "/v1/venues/"+venueID, owner.Token, map[string]any{"status": "published"}), 422)
	h.expect(h.do("PATCH", "/v1/admin/cities/tetouan", admin.Token, map[string]any{"active": true}), 200)
	cities := h.expect(h.do("GET", "/v1/cities", "", nil), 200)
	if len(cities.List) < 2 {
		t.Errorf("tetouan should now be listed: %s", cities.Raw)
	}
	h.expect(h.do("PATCH", "/v1/admin/cities/tetouan", admin.Token, map[string]any{"active": false}), 200)

	// Players can become owners themselves; owners with venues cannot delete their account.
	up := h.expect(h.do("PATCH", "/v1/me", player.Token, map[string]any{"role": "owner"}), 200)
	if up.str("role") != "owner" {
		t.Fatalf("upgrade: %s", up.Raw)
	}
	activeOwner := h.register("owner")
	h.venueWithPitch(activeOwner)
	h.expect(h.do("DELETE", "/v1/me", activeOwner.Token, map[string]any{"password": "correct horse"}), 409)
	h.expect(h.do("DELETE", "/v1/me", player.Token, map[string]any{"password": "wrong"}), 403)
	h.expect(h.do("DELETE", "/v1/me", player.Token, map[string]any{"password": "correct horse"}), 204)
	h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": player.Email, "password": "correct horse"}), 401)

	h.expect(h.do("GET", "/v1/meta", "", nil), 200)
	h.expect(h.do("GET", "/v1/nope", "", nil), 404)
	h.expect(h.do("GET", "/readyz", "", nil), 200)
}
