package store

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
)

func gameSelect(a *args, viewer *uuid.UUID, distance string) string {
	if distance == "" {
		distance = "NULL::float8"
	}
	return `
	SELECT g.id, g.organizer_id, u.display_name AS organizer_name, u.avatar_url AS organizer_avatar_url, g.title,
		g.description, g.starts_at, g.duration_minutes, g.format, g.skill_level, g.max_players,
		(SELECT count(*) FROM game_participants gp WHERE gp.game_id = g.id AND gp.status = 'joined')::int AS players_count,
		(SELECT count(*) FROM game_participants gp WHERE gp.game_id = g.id AND gp.status = 'waitlisted')::int AS waitlist_count,
		g.city_id, g.venue_id, v.name AS venue_name, g.booking_id, g.location_name, g.lat, g.lng, g.visibility,
		g.group_id, gr.name AS group_name, g.price_per_player_cents, g.status,
		(SELECT gp.status FROM game_participants gp WHERE gp.game_id = g.id AND gp.user_id = ` + a.add(viewer) + `::uuid) AS my_status,
		` + distance + ` AS distance_km, g.created_at
	FROM games g
	JOIN users u ON u.id = g.organizer_id
	LEFT JOIN venues v ON v.id = g.venue_id
	LEFT JOIN groups gr ON gr.id = g.group_id`
}

// GameFilter narrows a public game search.
type GameFilter struct {
	Viewer     *uuid.UUID
	Lat, Lng   *float64
	RadiusKm   float64
	CityID     string
	From, To   *time.Time
	Format     string
	SkillLevel string
	OnlyOpen   bool // hide full games
	Limit      int
	Offset     int
}

// SearchGames lists upcoming public games.
func (s *Store) SearchGames(ctx context.Context, f GameFilter) ([]domain.Game, error) {
	a := &args{}
	dist, within := "", ""
	if f.Lat != nil && f.Lng != nil {
		dist, within = distanceExpr(a, *f.Lat, *f.Lng, f.RadiusKm, "g")
	}
	sel := gameSelect(a, f.Viewer, dist)
	where := "g.visibility = 'public' AND g.status = 'open' AND u.suspended_at IS NULL"
	if within != "" {
		where += " AND " + within
	}
	from := time.Now()
	if f.From != nil && f.From.After(from) {
		from = *f.From
	}
	where += " AND g.starts_at > " + a.add(from)
	if f.To != nil {
		where += " AND g.starts_at < " + a.add(*f.To)
	}
	if f.CityID != "" {
		where += " AND g.city_id = " + a.add(f.CityID)
	}
	if f.Format != "" {
		where += " AND g.format = " + a.add(f.Format)
	}
	if f.SkillLevel != "" {
		where += " AND g.skill_level IN ('any', " + a.add(f.SkillLevel) + ")"
	}
	if f.OnlyOpen {
		where += " AND (SELECT count(*) FROM game_participants gp WHERE gp.game_id = g.id AND gp.status = 'joined') < g.max_players"
	}
	order := "g.starts_at"
	if dist != "" {
		order = "g.starts_at::date, distance_km, g.starts_at"
	}
	sql := sel + " WHERE " + where + " ORDER BY " + order + ", g.id LIMIT " + a.add(f.Limit+1) + " OFFSET " + a.add(f.Offset)
	return many[domain.Game](ctx, s.db, sql, a.vals...)
}

// GameByID loads one game as seen by viewer.
func (s *Store) GameByID(ctx context.Context, id uuid.UUID, viewer *uuid.UUID) (domain.Game, error) {
	a := &args{}
	sel := gameSelect(a, viewer, "")
	return one[domain.Game](ctx, s.db, sel+" WHERE g.id = "+a.add(id), a.vals...)
}

// GameParticipants lists a game's participants (joined first, then waitlist, then invited).
func (s *Store) GameParticipants(ctx context.Context, gameID uuid.UUID) ([]domain.Participant, error) {
	return many[domain.Participant](ctx, s.db, `
		SELECT gp.user_id, u.display_name, u.avatar_url, u.skill_level, u.positions, gp.status, gp.created_at
		FROM game_participants gp JOIN users u ON u.id = gp.user_id
		WHERE gp.game_id = $1
		ORDER BY CASE gp.status WHEN 'joined' THEN 0 WHEN 'waitlisted' THEN 1 ELSE 2 END, gp.created_at`, gameID)
}

// ParticipantIDs returns the users with the given statuses in a game.
func (s *Store) ParticipantIDs(ctx context.Context, gameID uuid.UUID, statuses ...string) ([]uuid.UUID, error) {
	return collectIDs(ctx, s.db, `SELECT user_id FROM game_participants WHERE game_id = $1 AND status = ANY($2)`, gameID, statuses)
}

// UserGames lists games the user participates in, organises, or that belong to their groups.
func (s *Store) UserGames(ctx context.Context, userID uuid.UUID, past bool, limit, offset int) ([]domain.Game, error) {
	a := &args{}
	sel := gameSelect(a, &userID, "")
	u := a.add(userID)
	cond, order := "g.starts_at + make_interval(mins => g.duration_minutes) > now()", "g.starts_at"
	if past {
		cond, order = "g.starts_at + make_interval(mins => g.duration_minutes) <= now()", "g.starts_at DESC"
	}
	sql := sel + ` WHERE (g.organizer_id = ` + u + `
		OR g.id IN (SELECT game_id FROM game_participants WHERE user_id = ` + u + `)
		OR (g.visibility = 'group' AND g.group_id IN (SELECT group_id FROM group_members WHERE user_id = ` + u + `)))
		AND ` + cond + ` ORDER BY ` + order + ` LIMIT ` + a.add(limit+1) + ` OFFSET ` + a.add(offset)
	return many[domain.Game](ctx, s.db, sql, a.vals...)
}

// GroupGames lists a group's upcoming games.
func (s *Store) GroupGames(ctx context.Context, groupID uuid.UUID, viewer *uuid.UUID, limit int) ([]domain.Game, error) {
	a := &args{}
	sel := gameSelect(a, viewer, "")
	sql := sel + " WHERE g.group_id = " + a.add(groupID) +
		" AND g.starts_at + make_interval(mins => g.duration_minutes) > now() ORDER BY g.starts_at LIMIT " + a.add(limit)
	return many[domain.Game](ctx, s.db, sql, a.vals...)
}

// NewGame is the input for creating a game.
type NewGame struct {
	OrganizerID         uuid.UUID
	Title               string
	Description         string
	StartsAt            time.Time
	DurationMinutes     int
	Format              string
	SkillLevel          string
	MaxPlayers          int
	CityID              string
	VenueID             *uuid.UUID
	BookingID           *uuid.UUID
	LocationName        string
	Lat, Lng            float64
	Visibility          string
	GroupID             *uuid.UUID
	ScheduleID          *uuid.UUID
	PricePerPlayerCents int
}

// CreateGame inserts a game and joins the organizer to it.
// For scheduled games it is idempotent per (schedule, start) and returns ErrAlreadyJoined on duplicates.
func (s *Store) CreateGame(ctx context.Context, n NewGame) (uuid.UUID, error) {
	var id uuid.UUID
	err := s.InTx(ctx, func(tx *Store) error {
		err := tx.db.QueryRow(ctx, `
			INSERT INTO games (organizer_id, title, description, starts_at, duration_minutes, format, skill_level,
				max_players, city_id, venue_id, booking_id, location_name, lat, lng, visibility, group_id, schedule_id,
				price_per_player_cents)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
			ON CONFLICT (schedule_id, starts_at) DO NOTHING
			RETURNING id`,
			n.OrganizerID, n.Title, n.Description, n.StartsAt, n.DurationMinutes, n.Format, n.SkillLevel, n.MaxPlayers,
			n.CityID, n.VenueID, n.BookingID, n.LocationName, n.Lat, n.Lng, n.Visibility, n.GroupID, n.ScheduleID,
			n.PricePerPlayerCents).Scan(&id)
		if errors.Is(mapErr(err), ErrNotFound) {
			return ErrAlreadyJoined
		}
		if isFKViolation(err) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		_, err = tx.db.Exec(ctx, `INSERT INTO game_participants (game_id, user_id, status) VALUES ($1, $2, 'joined')`, id, n.OrganizerID)
		return err
	})
	return id, err
}

// UpdateGame applies a partial update to an open game.
func (s *Store) UpdateGame(ctx context.Context, id uuid.UUID, p *Patch) error {
	if p.Empty() {
		return nil
	}
	sql, a := p.build("games", "id", id, "status = 'open'")
	tag, err := s.db.Exec(ctx, sql, a...)
	if err == nil && tag.RowsAffected() == 0 {
		return ErrGameClosed
	}
	return err
}

// CancelGame cancels an open game and returns the participants to notify.
func (s *Store) CancelGame(ctx context.Context, id uuid.UUID) ([]uuid.UUID, error) {
	tag, err := s.db.Exec(ctx, `UPDATE games SET status = 'cancelled', updated_at = now() WHERE id = $1 AND status = 'open'`, id)
	if err != nil {
		return nil, err
	}
	if tag.RowsAffected() == 0 {
		return nil, ErrGameClosed
	}
	return s.ParticipantIDs(ctx, id, domain.ParticipantJoined, domain.ParticipantWaitlisted, domain.ParticipantInvited)
}

// JoinGame adds the user to a game, or to its waitlist when full. Returns the resulting status.
func (s *Store) JoinGame(ctx context.Context, gameID, userID uuid.UUID) (string, error) {
	var status string
	err := s.InTx(ctx, func(tx *Store) error {
		var st, visibility string
		var startsAt time.Time
		var maxPlayers int
		var groupID *uuid.UUID
		err := tx.db.QueryRow(ctx, `SELECT status, visibility, starts_at, max_players, group_id FROM games WHERE id = $1 FOR UPDATE`, gameID).
			Scan(&st, &visibility, &startsAt, &maxPlayers, &groupID)
		if err != nil {
			return mapErr(err)
		}
		if st != "open" || !startsAt.After(time.Now()) {
			return ErrGameClosed
		}
		var current *string
		err = tx.db.QueryRow(ctx, `SELECT status FROM game_participants WHERE game_id = $1 AND user_id = $2`, gameID, userID).Scan(&current)
		if err != nil && !errors.Is(mapErr(err), ErrNotFound) {
			return err
		}
		if current != nil && *current != domain.ParticipantInvited {
			return ErrAlreadyJoined
		}
		switch visibility {
		case "group":
			if current == nil {
				if _, err := tx.MemberRole(ctx, *groupID, userID); err != nil {
					if errors.Is(err, ErrNotFound) {
						return ErrNotMember
					}
					return err
				}
			}
		case "private":
			if current == nil {
				return ErrNotInvited
			}
		}
		var joined int
		if err := tx.db.QueryRow(ctx, `SELECT count(*) FROM game_participants WHERE game_id = $1 AND status = 'joined'`, gameID).Scan(&joined); err != nil {
			return err
		}
		status = domain.ParticipantJoined
		if joined >= maxPlayers {
			status = domain.ParticipantWaitlisted
		}
		_, err = tx.db.Exec(ctx, `
			INSERT INTO game_participants (game_id, user_id, status) VALUES ($1, $2, $3)
			ON CONFLICT (game_id, user_id) DO UPDATE SET status = EXCLUDED.status, created_at = now(), updated_at = now()`,
			gameID, userID, status)
		return err
	})
	return status, err
}

// LeaveGame removes the user from a game. If a joined player leaves, the first
// waitlisted player is promoted; their id is returned.
func (s *Store) LeaveGame(ctx context.Context, gameID, userID uuid.UUID) (*uuid.UUID, error) {
	var promoted *uuid.UUID
	err := s.InTx(ctx, func(tx *Store) error {
		var organizer uuid.UUID
		if err := tx.db.QueryRow(ctx, `SELECT organizer_id FROM games WHERE id = $1 FOR UPDATE`, gameID).Scan(&organizer); err != nil {
			return mapErr(err)
		}
		if organizer == userID {
			return ErrOrganizerLeave
		}
		var was string
		err := tx.db.QueryRow(ctx, `DELETE FROM game_participants WHERE game_id = $1 AND user_id = $2 RETURNING status`, gameID, userID).Scan(&was)
		if err != nil {
			return mapErr(err)
		}
		if was != domain.ParticipantJoined {
			return nil
		}
		var next uuid.UUID
		err = tx.db.QueryRow(ctx, `
			UPDATE game_participants SET status = 'joined', updated_at = now()
			WHERE game_id = $1 AND user_id = (
				SELECT user_id FROM game_participants WHERE game_id = $1 AND status = 'waitlisted'
				ORDER BY created_at LIMIT 1)
			RETURNING user_id`, gameID).Scan(&next)
		if errors.Is(mapErr(err), ErrNotFound) {
			return nil
		}
		if err != nil {
			return err
		}
		promoted = &next
		return nil
	})
	return promoted, err
}

// InviteToGame invites users who are not yet participants. Returns those newly invited.
func (s *Store) InviteToGame(ctx context.Context, gameID, inviter uuid.UUID, users []uuid.UUID) ([]uuid.UUID, error) {
	return collectIDs(ctx, s.db, `
		INSERT INTO game_participants (game_id, user_id, status, invited_by)
		SELECT $1, u.id, 'invited', $2 FROM users u WHERE u.id = ANY($3)
		ON CONFLICT (game_id, user_id) DO NOTHING
		RETURNING user_id`, gameID, inviter, users)
}

// GameReminder is a game starting soon whose players should be reminded.
type GameReminder struct {
	ID       uuid.UUID
	Title    string
	StartsAt time.Time
}

// ClaimGameReminders marks games starting within `within` as reminded and returns them.
func (s *Store) ClaimGameReminders(ctx context.Context, within time.Duration) ([]GameReminder, error) {
	rows, err := s.db.Query(ctx, `
		UPDATE games SET reminder_sent_at = now()
		WHERE status = 'open' AND reminder_sent_at IS NULL
		  AND starts_at > now() AND starts_at <= now() + make_interval(secs => $1)
		RETURNING id, title, starts_at`, within.Seconds())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []GameReminder
	for rows.Next() {
		var g GameReminder
		if err := rows.Scan(&g.ID, &g.Title, &g.StartsAt); err != nil {
			return nil, err
		}
		out = append(out, g)
	}
	return out, rows.Err()
}

// CompletePastGames marks finished open games as completed.
func (s *Store) CompletePastGames(ctx context.Context) (int64, error) {
	tag, err := s.db.Exec(ctx, `UPDATE games SET status = 'completed', updated_at = now()
		WHERE status = 'open' AND starts_at + make_interval(mins => duration_minutes) < now()`)
	return tag.RowsAffected(), err
}

func collectIDs(ctx context.Context, db DBTX, sql string, a ...any) ([]uuid.UUID, error) {
	rows, err := db.Query(ctx, sql, a...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	ids := []uuid.UUID{}
	for rows.Next() {
		var id uuid.UUID
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}
