package store

import (
	"context"
	"encoding/json"
	"errors"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
)

const bookingSelect = `
	SELECT b.id, b.pitch_id, p.name AS pitch_name, p.format AS pitch_format, v.id AS venue_id, v.name AS venue_name,
		v.address AS venue_address, v.owner_id AS venue_owner_id, b.booker_id, u.display_name AS booker_name,
		u.phone AS booker_phone, b.starts_at, b.ends_at, b.status, b.payment_method, b.price_cents, b.currency,
		b.notes, b.cancelled_at, b.cancel_reason, b.created_at
	FROM bookings b
	JOIN pitches p ON p.id = b.pitch_id
	JOIN venues v ON v.id = p.venue_id
	JOIN users u ON u.id = b.booker_id`

// BookingRow is a booking (it carries the venue owner for authorisation).
type BookingRow = domain.Booking

// NewBooking is the input for creating a booking.
type NewBooking struct {
	PitchID       uuid.UUID
	BookerID      uuid.UUID
	StartsAt      time.Time
	EndsAt        time.Time
	Status        string
	PaymentMethod string
	PriceCents    int
	Notes         string
}

// CreateBooking reserves a slot. The exclusion constraint makes double booking impossible.
func (s *Store) CreateBooking(ctx context.Context, n NewBooking) (BookingRow, error) {
	var row BookingRow
	err := s.InTx(ctx, func(tx *Store) error {
		var closed bool
		if err := tx.db.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM pitch_closures
			WHERE pitch_id = $1 AND starts_at < $3 AND ends_at > $2)`, n.PitchID, n.StartsAt, n.EndsAt).Scan(&closed); err != nil {
			return err
		}
		if closed {
			return ErrSlotTaken
		}
		var id uuid.UUID
		err := tx.db.QueryRow(ctx, `
			INSERT INTO bookings (pitch_id, booker_id, starts_at, ends_at, status, payment_method, price_cents, notes)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
			n.PitchID, n.BookerID, n.StartsAt, n.EndsAt, n.Status, n.PaymentMethod, n.PriceCents, n.Notes).Scan(&id)
		if isExclusionViolation(err) {
			return ErrSlotTaken
		}
		if err != nil {
			return err
		}
		row, err = tx.BookingByID(ctx, id)
		return err
	})
	return row, err
}

// BookingByID loads one booking.
func (s *Store) BookingByID(ctx context.Context, id uuid.UUID) (BookingRow, error) {
	return one[BookingRow](ctx, s.db, bookingSelect+" WHERE b.id = $1", id)
}

// UserBookings lists a player's bookings, upcoming (soonest first) or past (latest first).
func (s *Store) UserBookings(ctx context.Context, userID uuid.UUID, past bool, limit, offset int) ([]domain.Booking, error) {
	cond, order := "b.ends_at > now()", "b.starts_at"
	if past {
		cond, order = "b.ends_at <= now()", "b.starts_at DESC"
	}
	return many[domain.Booking](ctx, s.db, bookingSelect+" WHERE b.booker_id = $1 AND "+cond+
		" ORDER BY "+order+" LIMIT $2 OFFSET $3", userID, limit+1, offset)
}

// OwnerBookingFilter narrows the owner's booking list.
type OwnerBookingFilter struct {
	VenueID *uuid.UUID
	From    *time.Time
	To      *time.Time
	Status  string
	Limit   int
	Offset  int
}

// OwnerBookings lists bookings across an owner's venues.
func (s *Store) OwnerBookings(ctx context.Context, ownerID uuid.UUID, f OwnerBookingFilter) ([]domain.Booking, error) {
	a := &args{}
	where := "v.owner_id = " + a.add(ownerID)
	if f.VenueID != nil {
		where += " AND v.id = " + a.add(*f.VenueID)
	}
	if f.From != nil {
		where += " AND b.ends_at > " + a.add(*f.From)
	}
	if f.To != nil {
		where += " AND b.starts_at < " + a.add(*f.To)
	}
	if f.Status != "" {
		where += " AND b.status = " + a.add(f.Status)
	}
	sql := bookingSelect + " WHERE " + where + " ORDER BY b.starts_at LIMIT " + a.add(f.Limit+1) + " OFFSET " + a.add(f.Offset)
	return many[domain.Booking](ctx, s.db, sql, a.vals...)
}

// CancelBooking cancels an active booking.
func (s *Store) CancelBooking(ctx context.Context, id, by uuid.UUID, reason string) (BookingRow, error) {
	tag, err := s.db.Exec(ctx, `
		UPDATE bookings SET status = 'cancelled', cancelled_at = now(), cancelled_by = $2, cancel_reason = $3, updated_at = now()
		WHERE id = $1 AND status IN ('pending_payment', 'confirmed')`, id, by, reason)
	if err != nil {
		return BookingRow{}, err
	}
	if tag.RowsAffected() == 0 {
		return BookingRow{}, ErrNotFound
	}
	if _, err := s.db.Exec(ctx, `UPDATE payments SET status = 'failed', updated_at = now() WHERE booking_id = $1 AND status = 'pending'`, id); err != nil {
		return BookingRow{}, err
	}
	return s.BookingByID(ctx, id)
}

// SetBookingStatus moves a booking from one of `from` statuses to `to`.
func (s *Store) SetBookingStatus(ctx context.Context, id uuid.UUID, to string, from ...string) (BookingRow, error) {
	tag, err := s.db.Exec(ctx, `UPDATE bookings SET status = $2, updated_at = now() WHERE id = $1 AND status = ANY($3)`, id, to, from)
	if isExclusionViolation(err) {
		return BookingRow{}, ErrSlotTaken
	}
	if err != nil {
		return BookingRow{}, err
	}
	if tag.RowsAffected() == 0 {
		return BookingRow{}, ErrNotFound
	}
	return s.BookingByID(ctx, id)
}

// ExpireStaleBookings expires unpaid online bookings older than maxAge and returns them.
func (s *Store) ExpireStaleBookings(ctx context.Context, maxAge time.Duration) ([]uuid.UUID, error) {
	rows, err := s.db.Query(ctx, `
		UPDATE bookings SET status = 'expired', updated_at = now()
		WHERE status = 'pending_payment' AND created_at < now() - make_interval(secs => $1)
		RETURNING id`, maxAge.Seconds())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []uuid.UUID
	for rows.Next() {
		var id uuid.UUID
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(ids) > 0 {
		_, err = s.db.Exec(ctx, `UPDATE payments SET status = 'failed', updated_at = now() WHERE booking_id = ANY($1) AND status = 'pending'`, ids)
	}
	return ids, err
}

// CompletePastBookings marks finished confirmed bookings as completed.
func (s *Store) CompletePastBookings(ctx context.Context) (int64, error) {
	tag, err := s.db.Exec(ctx, `UPDATE bookings SET status = 'completed', updated_at = now() WHERE status = 'confirmed' AND ends_at < now()`)
	return tag.RowsAffected(), err
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

const paymentCols = `id, booking_id, provider, order_id, amount_cents, currency, status, created_at`

// CreatePayment records a pending online payment.
func (s *Store) CreatePayment(ctx context.Context, bookingID uuid.UUID, provider, orderID string, amount int) (domain.Payment, error) {
	return one[domain.Payment](ctx, s.db, `
		INSERT INTO payments (booking_id, provider, order_id, amount_cents) VALUES ($1, $2, $3, $4)
		RETURNING `+paymentCols, bookingID, provider, orderID, amount)
}

// PendingPayment returns the booking's pending payment, if any.
func (s *Store) PendingPayment(ctx context.Context, bookingID uuid.UUID) (domain.Payment, error) {
	return one[domain.Payment](ctx, s.db, `SELECT `+paymentCols+` FROM payments
		WHERE booking_id = $1 AND status = 'pending' ORDER BY created_at DESC LIMIT 1`, bookingID)
}

// PaymentByID loads one payment.
func (s *Store) PaymentByID(ctx context.Context, id uuid.UUID) (domain.Payment, error) {
	return one[domain.Payment](ctx, s.db, `SELECT `+paymentCols+` FROM payments WHERE id = $1`, id)
}

// PaymentByOrderID loads a payment by the order id sent to the gateway.
func (s *Store) PaymentByOrderID(ctx context.Context, orderID string) (domain.Payment, error) {
	return one[domain.Payment](ctx, s.db, `SELECT `+paymentCols+` FROM payments WHERE order_id = $1`, orderID)
}

// SettlePayment records the gateway outcome and confirms the booking on success.
// It is idempotent: settling an already settled payment is a no-op.
func (s *Store) SettlePayment(ctx context.Context, paymentID uuid.UUID, succeeded bool, providerRef string, payload map[string]string) (BookingRow, bool, error) {
	var row BookingRow
	changed := false
	err := s.InTx(ctx, func(tx *Store) error {
		status := "failed"
		if succeeded {
			status = "succeeded"
		}
		raw, _ := json.Marshal(payload)
		var bookingID uuid.UUID
		err := tx.db.QueryRow(ctx, `
			UPDATE payments SET status = $2, provider_ref = $3, payload = $4, updated_at = now()
			WHERE id = $1 AND status = 'pending' RETURNING booking_id`, paymentID, status, providerRef, raw).Scan(&bookingID)
		if errors.Is(mapErr(err), ErrNotFound) {
			p, err := tx.PaymentByID(ctx, paymentID)
			if err != nil {
				return err
			}
			row, err = tx.BookingByID(ctx, p.BookingID)
			return err
		}
		if err != nil {
			return err
		}
		changed = true
		if succeeded {
			// Confirm even if it had just expired, as long as the slot is still free.
			if _, err = tx.db.Exec(ctx, "SAVEPOINT confirm_booking"); err != nil {
				return err
			}
			_, err = tx.db.Exec(ctx, `UPDATE bookings SET status = 'confirmed', updated_at = now()
				WHERE id = $1 AND status IN ('pending_payment', 'expired')`, bookingID)
			if isExclusionViolation(err) {
				// The slot was re-booked meanwhile: the booking stays expired and the
				// payment must be refunded manually (see docs/payments.md).
				_, err = tx.db.Exec(ctx, "ROLLBACK TO SAVEPOINT confirm_booking")
			}
		} else {
			_, err = tx.db.Exec(ctx, `UPDATE bookings SET status = 'expired', updated_at = now()
				WHERE id = $1 AND status = 'pending_payment'`, bookingID)
		}
		if err != nil {
			return err
		}
		row, err = tx.BookingByID(ctx, bookingID)
		return err
	})
	return row, changed, err
}

// ---------------------------------------------------------------------------
// Owner dashboard & admin
// ---------------------------------------------------------------------------

// OwnerSummary aggregates an owner's activity.
func (s *Store) OwnerSummary(ctx context.Context, ownerID uuid.UUID, monthStart time.Time) (domain.OwnerSummary, error) {
	var o domain.OwnerSummary
	err := s.db.QueryRow(ctx, `
		SELECT
			(SELECT count(*) FROM venues WHERE owner_id = $1)::int,
			(SELECT count(*) FROM pitches p JOIN venues v ON v.id = p.venue_id WHERE v.owner_id = $1 AND p.active)::int,
			(SELECT count(*) FROM bookings b JOIN pitches p ON p.id = b.pitch_id JOIN venues v ON v.id = p.venue_id
			  WHERE v.owner_id = $1 AND b.status = 'confirmed' AND b.starts_at > now())::int,
			(SELECT count(*) FROM bookings b JOIN pitches p ON p.id = b.pitch_id JOIN venues v ON v.id = p.venue_id
			  WHERE v.owner_id = $1 AND b.status IN ('confirmed', 'completed') AND b.starts_at >= $2)::int,
			(SELECT COALESCE(sum(b.price_cents), 0) FROM bookings b JOIN pitches p ON p.id = b.pitch_id JOIN venues v ON v.id = p.venue_id
			  WHERE v.owner_id = $1 AND b.status IN ('confirmed', 'completed') AND b.starts_at >= $2)::int`,
		ownerID, monthStart).Scan(&o.Venues, &o.Pitches, &o.UpcomingBookings, &o.BookingsThisMonth, &o.RevenueThisMonthCent)
	return o, err
}

// AdminVenues lists venues by status for moderation.
func (s *Store) AdminVenues(ctx context.Context, status string, limit, offset int) ([]domain.Venue, error) {
	return many[domain.Venue](ctx, s.db, venueSelect("")+` WHERE ($1 = '' OR v.status = $1)
		ORDER BY v.created_at DESC LIMIT $2 OFFSET $3`, status, limit+1, offset)
}

// AdminStats are platform-wide counters.
type AdminStats struct {
	Users    int `json:"users"`
	Owners   int `json:"owners"`
	Venues   int `json:"venues"`
	Games    int `json:"games"`
	Bookings int `json:"bookings"`
	Groups   int `json:"groups"`
}

// Stats returns platform-wide counters.
func (s *Store) Stats(ctx context.Context) (AdminStats, error) {
	var st AdminStats
	err := s.db.QueryRow(ctx, `SELECT
		(SELECT count(*) FROM users)::int, (SELECT count(*) FROM users WHERE role = 'owner')::int,
		(SELECT count(*) FROM venues)::int, (SELECT count(*) FROM games)::int,
		(SELECT count(*) FROM bookings)::int, (SELECT count(*) FROM groups)::int`).
		Scan(&st.Users, &st.Owners, &st.Venues, &st.Games, &st.Bookings, &st.Groups)
	return st, err
}
