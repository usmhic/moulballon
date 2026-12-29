package store

import (
	"context"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
)

// AccountState is what every signed-in request checks.
type AccountState struct {
	Role      string `db:"role"`
	Suspended bool   `db:"suspended"`
}

// AccountState reads an account's current role, whatever its token says.
func (s *Store) AccountState(ctx context.Context, id uuid.UUID) (AccountState, error) {
	return one[AccountState](ctx, s.db, `SELECT role, suspended_at IS NOT NULL AS suspended FROM users WHERE id = $1`, id)
}

// RecordAction adds a line to the log. Call it in the transaction of the change.
func (s *Store) RecordAction(ctx context.Context, adminID uuid.UUID, action, targetID, targetName, detail string) error {
	_, err := s.db.Exec(ctx, `INSERT INTO admin_actions (admin_id, action, target_id, target_name, detail)
		VALUES ($1, $2, $3, $4, $5)`, adminID, action, targetID, targetName, detail)
	return err
}

// AdminActions lists the log, latest first.
func (s *Store) AdminActions(ctx context.Context, limit, offset int) ([]domain.AdminAction, error) {
	return many[domain.AdminAction](ctx, s.db, `
		SELECT a.id, COALESCE(u.display_name, '') AS admin_name, a.action, a.target_id, a.target_name, a.detail, a.created_at
		FROM admin_actions a LEFT JOIN users u ON u.id = a.admin_id
		ORDER BY a.created_at DESC, a.id DESC LIMIT $1 OFFSET $2`, limit+1, offset)
}

// Stats returns platform-wide counters.
func (s *Store) Stats(ctx context.Context) (domain.AdminStats, error) {
	var st domain.AdminStats
	err := s.db.QueryRow(ctx, `SELECT
		(SELECT count(*) FROM users)::int, (SELECT count(*) FROM users WHERE role = 'owner')::int,
		(SELECT count(*) FROM venues)::int, (SELECT count(*) FROM games)::int,
		(SELECT count(*) FROM bookings)::int, (SELECT count(*) FROM groups)::int`).
		Scan(&st.Users, &st.Owners, &st.Venues, &st.Games, &st.Bookings, &st.Groups)
	return st, err
}

// Money that was paid online for a booking that will not happen, and is still here.
const refundDue = `(b.status IN ('cancelled', 'expired') AND EXISTS (SELECT 1 FROM payments pay
	WHERE pay.booking_id = b.id AND pay.status = 'succeeded' AND pay.refunded_at IS NULL))`

// Bookings that count: made, and neither cancelled nor left unpaid.
const keptBooking = `b.status IN ('confirmed', 'completed', 'no_show')`

func (s *Store) period(ctx context.Context, from, to int) (domain.AdminPeriod, error) {
	var p domain.AdminPeriod
	err := s.db.QueryRow(ctx, `
		WITH period AS (SELECT now() - make_interval(days => $1) AS starts, now() - make_interval(days => $2) AS ends)
		SELECT
			(SELECT count(*) FROM bookings b, period WHERE `+keptBooking+` AND b.created_at >= starts AND b.created_at < ends)::int,
			(SELECT COALESCE(sum(b.price_cents), 0) FROM bookings b, period WHERE `+keptBooking+` AND b.created_at >= starts AND b.created_at < ends)::int,
			(SELECT count(*) FROM games g, period WHERE g.status <> 'cancelled' AND g.created_at >= starts AND g.created_at < ends)::int,
			(SELECT count(*) FROM users u, period WHERE u.created_at >= starts AND u.created_at < ends)::int`, from, to).
		Scan(&p.Bookings, &p.ValueCents, &p.Games, &p.Users)
	return p, err
}

// AdminOverview gathers what waits, the last thirty days and the totals.
func (s *Store) AdminOverview(ctx context.Context) (domain.AdminOverview, error) {
	var o domain.AdminOverview
	err := s.db.QueryRow(ctx, `SELECT
		(SELECT count(*) FROM bookings b WHERE `+refundDue+`)::int,
		(SELECT count(*) FROM venues v WHERE v.status = 'published' AND v.created_at > now() - interval '7 days')::int`).
		Scan(&o.RefundsDue, &o.NewVenues)
	if err != nil {
		return o, err
	}
	if o.LastThirtyDays, err = s.period(ctx, 30, 0); err != nil {
		return o, err
	}
	if o.ThirtyBefore, err = s.period(ctx, 60, 30); err != nil {
		return o, err
	}
	if o.Totals, err = s.Stats(ctx); err != nil {
		return o, err
	}
	o.Days, err = many[domain.AdminDay](ctx, s.db, `
		WITH days AS (
			SELECT generate_series(today - 29, today, interval '1 day')::date AS day
			FROM (SELECT (now() AT TIME ZONE $1)::date AS today) t
		)
		SELECT to_char(d.day, 'YYYY-MM-DD') AS day, count(b.id)::int AS bookings, COALESCE(sum(b.price_cents), 0)::int AS value_cents
		FROM days d
		LEFT JOIN bookings b ON `+keptBooking+` AND b.created_at >= d.day::timestamp AT TIME ZONE $1
			AND b.created_at < (d.day + 1)::timestamp AT TIME ZONE $1
		GROUP BY d.day ORDER BY d.day`, domain.DefaultTimezone)
	return o, err
}

// AdminFilter narrows a list of the admin panel. Each list reads the fields it needs.
type AdminFilter struct {
	Q         string
	Role      string
	Status    string
	Suspended *bool
	RefundDue bool
	Limit     int
	Offset    int
}

// search adds "one of these columns contains Q".
func (f AdminFilter) search(a *args, columns ...string) string {
	if f.Q == "" {
		return ""
	}
	q := a.add("%" + likeEscape(f.Q) + "%")
	sql := " AND ("
	for i, c := range columns {
		if i > 0 {
			sql += " OR "
		}
		sql += c + "::text ILIKE " + q
	}
	return sql + ")"
}

func (f AdminFilter) page(a *args) string {
	return " LIMIT " + a.add(f.Limit+1) + " OFFSET " + a.add(f.Offset)
}

const adminUserSelect = `
	SELECT u.id, u.email, u.display_name, u.role, u.phone, u.city_id, u.suspended_at, u.suspended_reason, u.created_at,
		(SELECT count(*) FROM venues v WHERE v.owner_id = u.id)::int AS venues,
		(SELECT count(*) FROM bookings b WHERE b.booker_id = u.id)::int AS bookings,
		(SELECT count(*) FROM games g WHERE g.organizer_id = u.id)::int AS games,
		(SELECT max(t.created_at) FROM refresh_tokens t WHERE t.user_id = u.id) AS last_active_at
	FROM users u`

// AdminUsers lists accounts, newest first. Deleted ones are left out.
func (s *Store) AdminUsers(ctx context.Context, f AdminFilter) ([]domain.AdminUser, error) {
	a := &args{}
	where := " WHERE u.email NOT LIKE '%@deleted.invalid'" + f.search(a, "u.display_name", "u.email", "u.phone")
	if f.Role != "" {
		where += " AND u.role = " + a.add(f.Role)
	}
	if f.Suspended != nil {
		where += " AND (u.suspended_at IS NOT NULL) = " + a.add(*f.Suspended)
	}
	return many[domain.AdminUser](ctx, s.db, adminUserSelect+where+" ORDER BY u.created_at DESC, u.id"+f.page(a), a.vals...)
}

// AdminUser loads one account.
func (s *Store) AdminUser(ctx context.Context, id uuid.UUID) (domain.AdminUser, error) {
	return one[domain.AdminUser](ctx, s.db, adminUserSelect+" WHERE u.id = $1", id)
}

// SuspendUser closes an account and signs it out everywhere.
func (s *Store) SuspendUser(ctx context.Context, id uuid.UUID, reason string) error {
	return s.InTx(ctx, func(tx *Store) error {
		if _, err := tx.db.Exec(ctx, `UPDATE users SET suspended_at = now(), suspended_reason = $2, updated_at = now() WHERE id = $1`, id, reason); err != nil {
			return err
		}
		if _, err := tx.db.Exec(ctx, `DELETE FROM devices WHERE user_id = $1`, id); err != nil {
			return err
		}
		return tx.RevokeAllRefreshTokens(ctx, id)
	})
}

// RestoreUser opens a suspended account again.
func (s *Store) RestoreUser(ctx context.Context, id uuid.UUID) error {
	_, err := s.db.Exec(ctx, `UPDATE users SET suspended_at = NULL, suspended_reason = NULL, updated_at = now() WHERE id = $1`, id)
	return err
}

// SetRole changes what an account may do.
func (s *Store) SetRole(ctx context.Context, id uuid.UUID, role string) error {
	_, err := s.db.Exec(ctx, `UPDATE users SET role = $2, updated_at = now() WHERE id = $1`, id, role)
	return err
}

// AdminVenues lists venues, newest first.
func (s *Store) AdminVenues(ctx context.Context, f AdminFilter) ([]domain.AdminVenue, error) {
	a := &args{}
	where := " WHERE true" + f.search(a, "v.name", "v.address", "o.display_name", "o.email")
	if f.Status != "" {
		where += " AND " + venueStatus + " = " + a.add(f.Status)
	}
	return many[domain.AdminVenue](ctx, s.db, venueSelect("", `o.display_name AS owner_name, o.email AS owner_email,
		(SELECT count(*) FROM pitches pi WHERE pi.venue_id = v.id AND pi.active)::int AS pitches,
		(SELECT count(*) FROM bookings b JOIN pitches pi ON pi.id = b.pitch_id
		  WHERE pi.venue_id = v.id AND b.status = 'confirmed' AND b.starts_at > now())::int AS upcoming_bookings`)+
		where+" ORDER BY v.created_at DESC, v.id"+f.page(a), a.vals...)
}

// AdminBookings lists every booking, the latest one made first.
func (s *Store) AdminBookings(ctx context.Context, f AdminFilter) ([]domain.AdminBooking, error) {
	a := &args{}
	where := " WHERE true" + f.search(a, "v.name", "u.display_name", "u.email", "u.phone")
	if f.Status != "" {
		where += " AND b.status = " + a.add(f.Status)
	}
	if f.RefundDue {
		where += " AND " + refundDue
	}
	return many[domain.AdminBooking](ctx, s.db, `SELECT `+bookingCols+`, u.email AS booker_email,
		(SELECT o.display_name FROM users o WHERE o.id = v.owner_id) AS owner_name, `+refundDue+` AS refund_due`+
		bookingFrom+where+" ORDER BY b.created_at DESC, b.id"+f.page(a), a.vals...)
}

// MarkRefunded records that a booking's online payment was given back.
func (s *Store) MarkRefunded(ctx context.Context, bookingID uuid.UUID) error {
	tag, err := s.db.Exec(ctx, `UPDATE payments pay SET refunded_at = now(), updated_at = now() FROM bookings b
		WHERE b.id = pay.booking_id AND b.id = $1 AND pay.status = 'succeeded' AND pay.refunded_at IS NULL
			AND b.status IN ('cancelled', 'expired')`, bookingID)
	if err == nil && tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return err
}

// AdminGames lists every game, the latest one to be played first.
func (s *Store) AdminGames(ctx context.Context, f AdminFilter) ([]domain.Game, error) {
	a := &args{}
	sel := gameSelect(a, nil, "")
	where := " WHERE true" + f.search(a, "g.title", "g.location_name", "u.display_name", "u.email")
	if f.Status != "" {
		where += " AND g.status = " + a.add(f.Status)
	}
	return many[domain.Game](ctx, s.db, sel+where+" ORDER BY g.starts_at DESC, g.id"+f.page(a), a.vals...)
}

// AdminGroups lists private communities, newest first.
func (s *Store) AdminGroups(ctx context.Context, f AdminFilter) ([]domain.AdminGroup, error) {
	a := &args{}
	where := " WHERE true" + f.search(a, "g.name", "u.display_name", "u.email")
	return many[domain.AdminGroup](ctx, s.db, `
		SELECT g.id, g.name, g.description, g.city_id, u.display_name AS owner_name, g.created_at,
			(SELECT count(*) FROM group_members m WHERE m.group_id = g.id)::int AS members_count
		FROM groups g JOIN users u ON u.id = g.owner_id`+where+" ORDER BY g.created_at DESC, g.id"+f.page(a), a.vals...)
}

// AdminCities lists every city with its venues and players.
func (s *Store) AdminCities(ctx context.Context) ([]domain.AdminCity, error) {
	return many[domain.AdminCity](ctx, s.db, `
		SELECT `+cityColumns+`, r.name AS region_name,
			(SELECT count(*) FROM venues v WHERE v.city_id = c.id AND v.status = 'published')::int AS venues,
			(SELECT count(*) FROM users u WHERE u.city_id = c.id)::int AS players
		FROM cities c JOIN regions r ON r.id = c.region_id ORDER BY c.active DESC, c.sort, c.name`)
}
