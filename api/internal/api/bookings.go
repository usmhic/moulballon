package api

import (
	"crypto/rand"
	"encoding/base64"
	"errors"
	"html/template"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
	"github.com/usmhic/moulballon/api/internal/payments"
	"github.com/usmhic/moulballon/api/internal/store"
)

// PaymentWindow is how long an online booking holds its slot while unpaid.
const PaymentWindow = 15 * time.Minute

type bookingReq struct {
	PitchID         uuid.UUID `json:"pitchId"`
	StartsAt        time.Time `json:"startsAt"`
	DurationMinutes int       `json:"durationMinutes"`
	PaymentMethod   string    `json:"paymentMethod"`
	Notes           string    `json:"notes"`
}

func (s *Server) createBooking(w http.ResponseWriter, r *http.Request) error {
	var in bookingReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	me := principal(r)
	if in.PaymentMethod == "" {
		in.PaymentMethod = "cash"
	}
	in.Notes = strings.TrimSpace(in.Notes)
	p := domain.Problems{}
	p.Check(in.PitchID != uuid.Nil, "pitchId", domain.MsgRequired)
	p.Check(!in.StartsAt.IsZero(), "startsAt", domain.MsgRequired)
	p.Check(domain.In(in.PaymentMethod, domain.PaymentMethods), "paymentMethod", domain.MsgInvalid)
	p.Check(domain.LenBetween(in.Notes, 0, 500), "notes", domain.MsgTooLong)
	if err := httpx.Validation(p); err != nil {
		return err
	}
	if in.PaymentMethod == "online" && s.payments == nil {
		return httpx.Unprocessable("online_payment_unavailable", "online payment is not available; pay at the venue")
	}
	pitch, err := s.store.PitchInfo(r.Context(), in.PitchID)
	if err != nil {
		return storeErr(err, "pitch")
	}
	if !pitch.Active || pitch.VenueStatus != "published" {
		return httpx.NotFound("pitch")
	}
	if in.DurationMinutes == 0 {
		in.DurationMinutes = pitch.SlotMinutes
	}
	hours, err := s.store.OpeningHours(r.Context(), pitch.VenueID)
	if err != nil {
		return err
	}
	loc := location(pitch.Timezone)
	if err := domain.CheckBookingWindow(in.StartsAt, in.DurationMinutes, pitch.SlotMinutes, loc, hours, s.now()); err != nil {
		return bookingWindowErr(err)
	}
	status := domain.BookingConfirmed
	if in.PaymentMethod == "online" {
		status = domain.BookingPendingPayment
	}
	b, err := s.store.CreateBooking(r.Context(), store.NewBooking{
		PitchID: pitch.ID, BookerID: me.UserID, StartsAt: in.StartsAt.UTC(),
		EndsAt:        in.StartsAt.UTC().Add(time.Duration(in.DurationMinutes) * time.Minute),
		Status:        status,
		PaymentMethod: in.PaymentMethod,
		PriceCents:    domain.PriceCents(pitch.PricePerHourCents, in.DurationMinutes),
		Notes:         in.Notes,
	})
	if err != nil {
		return storeErr(err, "pitch")
	}
	if b.Status == domain.BookingConfirmed {
		s.notifyBookingCreated(r, b)
	}
	httpx.JSON(w, http.StatusCreated, b)
	return nil
}

func bookingWindowErr(err error) error {
	code := map[error]string{
		domain.ErrBookingInPast:        "booking_in_past",
		domain.ErrBookingTooFarAhead:   "booking_too_far_ahead",
		domain.ErrBookingDuration:      "invalid_duration",
		domain.ErrBookingClosed:        "venue_closed",
		domain.ErrBookingSlotAlignment: "invalid_slot",
	}[err]
	if code == "" {
		return err
	}
	return httpx.Unprocessable(code, err.Error())
}

func bookingData(b domain.Booking) map[string]any {
	return map[string]any{
		"bookingId": b.ID, "venueId": b.VenueID, "venueName": b.VenueName, "pitchName": b.PitchName,
		"startsAt": b.StartsAt, "bookerName": b.BookerName,
	}
}

func (s *Server) notifyBookingCreated(r *http.Request, b domain.Booking) {
	if b.VenueOwnerID != b.BookerID {
		s.notify(r.Context(), domain.NotifyBookingCreated, bookingData(b), b.VenueOwnerID)
	}
}

// visibleBooking loads a booking the caller booked, manages, or administers.
func (s *Server) visibleBooking(r *http.Request) (domain.Booking, error) {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return domain.Booking{}, err
	}
	b, err := s.store.BookingByID(r.Context(), id)
	if err != nil {
		return b, storeErr(err, "booking")
	}
	me := principal(r)
	if b.BookerID != me.UserID && b.VenueOwnerID != me.UserID && !isAdmin(me) {
		return b, httpx.NotFound("booking")
	}
	return b, nil
}

func (s *Server) getBooking(w http.ResponseWriter, r *http.Request) error {
	b, err := s.visibleBooking(r)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, b)
	return nil
}

type cancelReq struct {
	Reason string `json:"reason"`
}

func (s *Server) cancelBooking(w http.ResponseWriter, r *http.Request) error {
	b, err := s.visibleBooking(r)
	if err != nil {
		return err
	}
	var in cancelReq
	if err := decodeOptional(r, &in); err != nil {
		return err
	}
	in.Reason = strings.TrimSpace(in.Reason)
	if !domain.LenBetween(in.Reason, 0, 200) {
		return httpx.Validation(map[string]string{"reason": domain.MsgTooLong})
	}
	me := principal(r)
	asBooker := b.BookerID == me.UserID && b.VenueOwnerID != me.UserID && !isAdmin(me)
	if !domain.CanCancelBooking(b.Status, b.StartsAt, s.now(), asBooker) {
		return httpx.Conflict("cannot_cancel", "this booking can no longer be cancelled online; contact the venue")
	}
	var out domain.Booking
	cancel := func(tx *store.Store) (err error) {
		out, err = tx.CancelBooking(r.Context(), b.ID, me.UserID, in.Reason)
		return err
	}
	byAdmin := overrides(r, b.BookerID, b.VenueOwnerID)
	if byAdmin {
		err = s.adminDo(r, domain.ActionBookingCancelled, b.ID.String(), bookingLabel(b), in.Reason, cancel)
	} else {
		err = cancel(s.store)
	}
	if err != nil {
		return storeErr(err, "booking")
	}
	data := bookingData(out)
	data["reason"] = in.Reason
	if me.UserID == b.BookerID {
		if b.VenueOwnerID != b.BookerID && b.Status == domain.BookingConfirmed {
			s.notify(r.Context(), domain.NotifyBookingCancelled, data, b.VenueOwnerID)
		}
	} else {
		s.notify(r.Context(), domain.NotifyBookingCancelled, data, b.BookerID)
		if byAdmin && b.VenueOwnerID != b.BookerID {
			s.notify(r.Context(), domain.NotifyBookingCancelled, data, b.VenueOwnerID)
		}
	}
	httpx.JSON(w, 200, out)
	return nil
}

type checkoutResp struct {
	PaymentID uuid.UUID `json:"paymentId"`
	URL       string    `json:"url"`
	ExpiresAt time.Time `json:"expiresAt"`
}

// checkoutBooking starts (or resumes) the online payment of a booking and
// returns a signed URL that opens the gateway in a browser.
func (s *Server) checkoutBooking(w http.ResponseWriter, r *http.Request) error {
	b, err := s.visibleBooking(r)
	if err != nil {
		return err
	}
	if b.BookerID != principal(r).UserID {
		return httpx.Forbidden()
	}
	if s.payments == nil {
		return httpx.Unprocessable("online_payment_unavailable", "online payment is not available")
	}
	if b.Status != domain.BookingPendingPayment {
		return httpx.Conflict("not_payable", "this booking does not await payment")
	}
	pay, err := s.store.PendingPayment(r.Context(), b.ID)
	if errors.Is(err, store.ErrNotFound) {
		pay, err = s.store.CreatePayment(r.Context(), b.ID, s.payments.Name(), payments.NewOrderID(), b.PriceCents)
	}
	if err != nil {
		return err
	}
	exp := b.CreatedAt.Add(PaymentWindow)
	if !exp.After(s.now()) {
		return httpx.Conflict("payment_window_closed", "the payment window has closed; book again")
	}
	url := s.cfg.PublicURL + "/v1/payments/checkout/" + pay.ID.String() +
		"?exp=" + strconv.FormatInt(exp.Unix(), 10) + "&sig=" + s.signer.Sign(pay.ID.String(), exp)
	if fromApp(r) {
		url += "&app=true"
	}
	httpx.JSON(w, 200, checkoutResp{PaymentID: pay.ID, URL: url, ExpiresAt: exp})
	return nil
}

var checkoutTmpl = template.Must(template.New("checkout").Parse(`<!DOCTYPE html>
<html lang="{{.Lang}}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moul Ballon - Payment</title>
<style nonce="{{.Nonce}}">body{font-family:system-ui,sans-serif;background:#f4f7f2;color:#14281d;display:grid;place-items:center;min-height:100vh;margin:0}
main{background:#fff;border-radius:16px;padding:32px;max-width:420px;width:90%;box-shadow:0 8px 30px #0001;text-align:center}
.amount{font-size:2rem;font-weight:700;margin:8px 0 24px}button{font:inherit;font-weight:600;border:0;border-radius:10px;padding:12px 20px;margin:4px;cursor:pointer}
.ok{background:#16a34a;color:#fff}.ko{background:#e5e7eb;color:#111}.note{font-size:.85rem;color:#666;margin-top:16px}</style></head>
<body><main>
<h1>{{.Venue}}</h1><p>{{.When}}</p><div class="amount">{{.Amount}} MAD</div>
<form id="pay" method="post" action="{{.Form.Action}}">
{{range $k, $v := .Form.Fields}}<input type="hidden" name="{{$k}}" value="{{$v}}">
{{end}}{{if .Sandbox}}<button class="ok" name="outcome" value="approve">Approve test payment</button>
<button class="ko" name="outcome" value="decline">Decline</button>
<p class="note">Sandbox gateway: no real money is involved.</p>{{else}}<button class="ok" type="submit">Continue to secure payment</button>{{end}}
</form>
{{if .Form.AutoSubmit}}<script nonce="{{.Nonce}}">document.getElementById("pay").submit()</script>{{end}}
</main></body></html>`))

// checkoutPage renders the form that hands the payer over to the gateway.
func (s *Server) checkoutPage(w http.ResponseWriter, r *http.Request) error {
	if s.payments == nil {
		return httpx.NotFound("payment")
	}
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	expUnix, _ := strconv.ParseInt(r.URL.Query().Get("exp"), 10, 64)
	if !s.signer.Verify(id.String(), time.Unix(expUnix, 0), r.URL.Query().Get("sig")) {
		return &httpx.Error{Status: 403, Code: "link_expired", Message: "this payment link is invalid or has expired"}
	}
	pay, err := s.store.PaymentByID(r.Context(), id)
	if err != nil {
		return storeErr(err, "payment")
	}
	b, err := s.store.BookingByID(r.Context(), pay.BookingID)
	if err != nil {
		return storeErr(err, "booking")
	}
	if pay.Status != "pending" || b.Status != domain.BookingPendingPayment {
		http.Redirect(w, r, s.bookingReturnURL(b.ID, b.Status == domain.BookingConfirmed, fromApp(r)), http.StatusSeeOther)
		return nil
	}
	u, err := s.store.UserByID(r.Context(), b.BookerID)
	if err != nil {
		return err
	}
	okURL, failURL := s.bookingReturnURL(b.ID, true, false), s.bookingReturnURL(b.ID, false, false)
	if fromApp(r) {
		// A gateway may refuse the address of an app, so it goes through paymentReturn.
		back := s.cfg.PublicURL + "/v1/payments/return/" + b.ID.String()
		okURL, failURL = back+"?payment=success", back+"?payment=failed"
	}
	form, err := s.payments.Checkout(payments.CheckoutRequest{
		OrderID:     pay.OrderID,
		AmountCents: pay.AmountCents,
		OkURL:       okURL,
		FailURL:     failURL,
		CallbackURL: s.cfg.PublicURL + "/v1/payments/cmi/callback",
		ShopURL:     s.cfg.WebURL,
		Email:       u.Email,
		Name:        u.DisplayName,
		Lang:        u.Locale,
	})
	if err != nil {
		return err
	}
	formTargets := formOrigin(form.Action)
	if fromApp(r) {
		// Browsers check the page the form ends up on too, which is the app.
		formTargets += " " + s.cfg.PublicURL + " " + appScheme + ":"
		if s.payments.Name() == "sandbox" {
			form.Action += "?app=true"
		}
	}
	nonceBytes := make([]byte, 16)
	_, _ = rand.Read(nonceBytes)
	nonce := base64.StdEncoding.EncodeToString(nonceBytes)
	h := w.Header()
	h.Set("Content-Type", "text/html; charset=utf-8")
	h.Set("Cache-Control", "no-store")
	h.Set("Content-Security-Policy", "default-src 'none'; style-src 'nonce-"+nonce+"'; script-src 'nonce-"+nonce+
		"'; form-action "+formTargets+"; frame-ancestors 'none'; base-uri 'none'")
	return checkoutTmpl.Execute(w, map[string]any{
		"Lang":    u.Locale,
		"Nonce":   nonce,
		"Venue":   b.VenueName + " · " + b.PitchName,
		"When":    b.StartsAt.In(location(domain.DefaultTimezone)).Format("02/01/2006 15:04"),
		"Amount":  payments.FormatAmount(pay.AmountCents),
		"Form":    form,
		"Sandbox": s.payments.Name() == "sandbox",
	})
}

// formOrigin returns scheme://host of a URL for the CSP form-action directive.
func formOrigin(action string) string {
	if i := strings.Index(action, "://"); i > 0 {
		if j := strings.IndexByte(action[i+3:], '/'); j >= 0 {
			return action[:i+3+j]
		}
	}
	return action
}

// appScheme is what the addresses of the mobile app start with (see mobile/app.json).
const appScheme = "moulballon"

// fromApp reports whether the payer came from the mobile app, and goes back to it.
func fromApp(r *http.Request) bool { return r.URL.Query().Get("app") == "true" }

// paymentReturn is where a gateway sends a payer who came from the mobile app. Like the
// return to the web app it proves nothing: only the signed callback confirms a booking.
func (s *Server) paymentReturn(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	http.Redirect(w, r, s.bookingReturnURL(id, r.URL.Query().Get("payment") == "success", true), http.StatusSeeOther)
	return nil
}

func (s *Server) bookingReturnURL(id uuid.UUID, ok, app bool) string {
	outcome := "failed"
	if ok {
		outcome = "success"
	}
	base := s.cfg.WebURL
	if app {
		base = appScheme + ":/"
	}
	return base + "/bookings/" + id.String() + "?payment=" + outcome
}

// settle verifies a gateway notification and applies it. It reports whether
// the booking ended up confirmed.
func (s *Server) settle(r *http.Request) (domain.Booking, bool, error) {
	if err := r.ParseForm(); err != nil {
		return domain.Booking{}, false, httpx.BadRequest("invalid form")
	}
	res, err := s.payments.VerifyCallback(r.PostForm)
	if err != nil {
		s.log.WarnContext(r.Context(), "payment callback rejected", "err", err, "ip", httpx.ClientIP(r, s.cfg.TrustProxy))
		return domain.Booking{}, false, &httpx.Error{Status: 400, Code: "bad_signature", Message: "invalid signature"}
	}
	pay, err := s.store.PaymentByOrderID(r.Context(), res.OrderID)
	if err != nil {
		return domain.Booking{}, false, storeErr(err, "payment")
	}
	if amt, ok := res.Raw["amount"]; ok && amt != payments.FormatAmount(pay.AmountCents) {
		s.log.ErrorContext(r.Context(), "payment amount mismatch", "order", res.OrderID, "got", amt)
		res.Approved = false
	}
	b, changed, err := s.store.SettlePayment(r.Context(), pay.ID, res.Approved, res.ProviderRef, res.Raw)
	if err != nil {
		return b, false, err
	}
	confirmed := b.Status == domain.BookingConfirmed || b.Status == domain.BookingCompleted
	if changed && confirmed {
		s.notify(r.Context(), domain.NotifyBookingConfirmed, bookingData(b), b.BookerID)
		s.notifyBookingCreated(r, b)
	}
	return b, confirmed, nil
}

// cmiCallback receives CMI's server-to-server notification. Replying FAILURE
// to an approved pre-authorisation (e.g. the slot was lost) releases the funds.
func (s *Server) cmiCallback(w http.ResponseWriter, r *http.Request) error {
	if s.payments == nil || s.payments.Name() != "cmi" {
		return httpx.NotFound("route")
	}
	_, confirmed, err := s.settle(r)
	if err != nil {
		var he *httpx.Error
		if errors.As(err, &he) {
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
			_, _ = w.Write([]byte(s.payments.CallbackReply(false)))
			return nil
		}
		return err
	}
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	_, _ = w.Write([]byte(s.payments.CallbackReply(confirmed)))
	return nil
}

// sandboxComplete is where the sandbox gateway page posts the developer's choice.
func (s *Server) sandboxComplete(w http.ResponseWriter, r *http.Request) error {
	if s.payments == nil || s.payments.Name() != "sandbox" {
		return httpx.NotFound("route")
	}
	b, confirmed, err := s.settle(r)
	if err != nil {
		return err
	}
	http.Redirect(w, r, s.bookingReturnURL(b.ID, confirmed, fromApp(r)), http.StatusSeeOther)
	return nil
}

// ---------------------------------------------------------------------------
// Owner dashboard
// ---------------------------------------------------------------------------

func (s *Server) ownerSummary(w http.ResponseWriter, r *http.Request) error {
	now := s.now().In(location(domain.DefaultTimezone))
	monthStart := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location())
	sum, err := s.store.OwnerSummary(r.Context(), principal(r).UserID, monthStart)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, sum)
	return nil
}

func (s *Server) ownerVenues(w http.ResponseWriter, r *http.Request) error {
	list, err := s.store.OwnerVenues(r.Context(), principal(r).UserID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

var bookingStatuses = []string{
	domain.BookingPendingPayment, domain.BookingConfirmed, domain.BookingCancelled,
	domain.BookingCompleted, domain.BookingNoShow, domain.BookingExpired,
}

func (s *Server) ownerBookings(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	f := store.OwnerBookingFilter{
		VenueID: q.UUID("venueId"),
		From:    q.Time("from"),
		To:      q.Time("to"),
		Status:  q.OneOf("status", bookingStatuses...),
		Limit:   limit,
		Offset:  offset,
	}
	if err := q.Err(); err != nil {
		return err
	}
	rows, err := s.store.OwnerBookings(r.Context(), principal(r).UserID, f)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

type bookingStatusReq struct {
	Status string `json:"status"`
}

// ownerSetBookingStatus lets the venue record what happened after kickoff.
func (s *Server) ownerSetBookingStatus(w http.ResponseWriter, r *http.Request) error {
	b, err := s.visibleBooking(r)
	if err != nil {
		return err
	}
	me := principal(r)
	if b.VenueOwnerID != me.UserID && !isAdmin(me) {
		return httpx.Forbidden()
	}
	var in bookingStatusReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if in.Status != domain.BookingCompleted && in.Status != domain.BookingNoShow {
		return httpx.Validation(map[string]string{"status": domain.MsgInvalid})
	}
	if b.StartsAt.After(s.now()) {
		return httpx.Conflict("not_started", "the booking has not started yet")
	}
	out, err := s.store.SetBookingStatus(r.Context(), b.ID, in.Status, domain.BookingConfirmed, domain.BookingCompleted, domain.BookingNoShow)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			return httpx.Conflict("invalid_transition", "only confirmed bookings can be marked")
		}
		return err
	}
	httpx.JSON(w, 200, out)
	return nil
}
