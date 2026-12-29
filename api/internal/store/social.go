package store

import (
	"context"
	"errors"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/usmhic/moulballon/api/internal/domain"
)

// PlayerFilter narrows a player search.
type PlayerFilter struct {
	Q          string
	CityID     string
	Position   string
	SkillLevel string
	Limit      int
	Offset     int
}

// SearchPlayers finds players by name, city, position and level.
func (s *Store) SearchPlayers(ctx context.Context, f PlayerFilter) ([]domain.Player, error) {
	a := &args{}
	where := "u.suspended_at IS NULL"
	order := "u.created_at DESC"
	if f.Q != "" {
		q := a.add(f.Q)
		where += " AND u.display_name ILIKE '%' || " + a.add(likeEscape(f.Q)) + " || '%'"
		order = "similarity(u.display_name, " + q + ") DESC, u.created_at DESC"
	}
	if f.CityID != "" {
		where += " AND u.city_id = " + a.add(f.CityID)
	}
	if f.Position != "" {
		where += " AND " + a.add(f.Position) + " = ANY(u.positions)"
	}
	if f.SkillLevel != "" {
		where += " AND u.skill_level = " + a.add(f.SkillLevel)
	}
	sql := `SELECT ` + playerCols + ` FROM users u WHERE ` + where + ` ORDER BY ` + order +
		` LIMIT ` + a.add(f.Limit+1) + ` OFFSET ` + a.add(f.Offset)
	return many[domain.Player](ctx, s.db, sql, a.vals...)
}

// PlayerProfile returns a public profile as seen by viewer (may be nil).
func (s *Store) PlayerProfile(ctx context.Context, id uuid.UUID, viewer *uuid.UUID) (domain.PlayerProfile, error) {
	p, err := one[domain.PlayerProfile](ctx, s.db, `
		SELECT `+playerCols+`,
			(SELECT count(*) FROM game_participants gp JOIN games g ON g.id = gp.game_id
			  WHERE gp.user_id = u.id AND gp.status = 'joined' AND g.status <> 'cancelled' AND g.starts_at < now())::int AS games_played,
			(SELECT count(*) FROM connections c
			  WHERE c.status = 'accepted' AND (c.requester_id = u.id OR c.addressee_id = u.id))::int AS connections_count
		FROM users u WHERE u.id = $1 AND u.suspended_at IS NULL`, id)
	if err != nil {
		return p, err
	}
	p.Endorsements, err = many[domain.EndorsementSummary](ctx, s.db, `
		SELECT skill, count(*)::int AS count, COALESCE(bool_or(endorser_id = $2), false) AS endorsed_by_me
		FROM endorsements WHERE endorsee_id = $1 GROUP BY skill ORDER BY count(*) DESC, skill`, id, viewer)
	if err != nil {
		return p, err
	}
	if viewer != nil && *viewer != id {
		st, err := s.connectionBetween(ctx, *viewer, id)
		if err != nil && !errors.Is(err, ErrNotFound) {
			return p, err
		}
		if err == nil {
			p.Connection = &st
		}
	}
	return p, nil
}

func (s *Store) connectionBetween(ctx context.Context, viewer, other uuid.UUID) (domain.ConnectionState, error) {
	var st domain.ConnectionState
	err := s.db.QueryRow(ctx, `
		SELECT id, status, requester_id = $1 FROM connections
		WHERE LEAST(requester_id, addressee_id) = LEAST($1::uuid, $2::uuid)
		  AND GREATEST(requester_id, addressee_id) = GREATEST($1::uuid, $2::uuid)`, viewer, other).
		Scan(&st.ID, &st.Status, &st.Outgoing)
	return st, mapErr(err)
}

// Endorse records that endorser vouches for a skill of endorsee. Returns false if it already existed.
func (s *Store) Endorse(ctx context.Context, endorser, endorsee uuid.UUID, skill string) (bool, error) {
	tag, err := s.db.Exec(ctx, `
		INSERT INTO endorsements (endorser_id, endorsee_id, skill) VALUES ($1, $2, $3)
		ON CONFLICT DO NOTHING`, endorser, endorsee, skill)
	if isFKViolation(err) {
		return false, ErrNotFound
	}
	return tag.RowsAffected() == 1, err
}

// Unendorse removes an endorsement.
func (s *Store) Unendorse(ctx context.Context, endorser, endorsee uuid.UUID, skill string) error {
	_, err := s.db.Exec(ctx, `DELETE FROM endorsements WHERE endorser_id = $1 AND endorsee_id = $2 AND skill = $3`, endorser, endorsee, skill)
	return err
}

// Outcomes of RequestConnection.
const (
	ConnectionUnchanged = iota // a request or connection already existed
	ConnectionRequested        // a new pending request was created
	ConnectionAccepted         // the other player had already asked: now connected
)

// RequestConnection asks `to` to connect. If `to` already asked `from`, the request is accepted.
// It returns the resulting state and what changed.
func (s *Store) RequestConnection(ctx context.Context, from, to uuid.UUID) (domain.ConnectionState, int, error) {
	var st domain.ConnectionState
	outcome := ConnectionUnchanged
	err := s.InTx(ctx, func(tx *Store) error {
		existing, err := tx.connectionBetween(ctx, from, to)
		switch {
		case err == nil && existing.Status == "pending" && !existing.Outgoing:
			_, err = tx.db.Exec(ctx, `UPDATE connections SET status = 'accepted', accepted_at = now() WHERE id = $1`, existing.ID)
			existing.Status, outcome = "accepted", ConnectionAccepted
			st = existing
			return err
		case err == nil:
			st = existing
			return nil
		case !errors.Is(err, ErrNotFound):
			return err
		}
		err = tx.db.QueryRow(ctx, `
			INSERT INTO connections (requester_id, addressee_id) VALUES ($1, $2) RETURNING id`, from, to).Scan(&st.ID)
		if isFKViolation(err) {
			return ErrNotFound
		}
		st.Status, st.Outgoing, outcome = "pending", true, ConnectionRequested
		return err
	})
	return st, outcome, err
}

// AcceptConnection accepts a pending request addressed to userID; returns the requester.
func (s *Store) AcceptConnection(ctx context.Context, id, userID uuid.UUID) (uuid.UUID, error) {
	var requester uuid.UUID
	err := s.db.QueryRow(ctx, `
		UPDATE connections SET status = 'accepted', accepted_at = now()
		WHERE id = $1 AND addressee_id = $2 AND status = 'pending' RETURNING requester_id`, id, userID).Scan(&requester)
	return requester, mapErr(err)
}

// DeleteConnection removes (or declines / cancels) a connection the user is part of.
func (s *Store) DeleteConnection(ctx context.Context, id, userID uuid.UUID) error {
	tag, err := s.db.Exec(ctx, `DELETE FROM connections WHERE id = $1 AND (requester_id = $2 OR addressee_id = $2)`, id, userID)
	if err == nil && tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return err
}

// ListConnections lists the user's accepted and pending connections.
func (s *Store) ListConnections(ctx context.Context, userID uuid.UUID) ([]domain.Connection, error) {
	rows, err := s.db.Query(ctx, `
		SELECT c.id, c.status, c.requester_id = $1, c.created_at, `+playerCols+`
		FROM connections c
		JOIN users u ON u.id = CASE WHEN c.requester_id = $1 THEN c.addressee_id ELSE c.requester_id END
		WHERE c.requester_id = $1 OR c.addressee_id = $1
		ORDER BY c.status = 'accepted', c.created_at DESC`, userID)
	if err != nil {
		return nil, err
	}
	out, err := pgx.CollectRows(rows, func(r pgx.CollectableRow) (domain.Connection, error) {
		var c domain.Connection
		p := &c.Player
		err := r.Scan(&c.ID, &c.Status, &c.Outgoing, &c.CreatedAt, &p.ID, &p.DisplayName, &p.AvatarURL, &p.CityID,
			&p.Bio, &p.Role, &p.Positions, &p.SkillLevel, &p.ExperienceYears, &p.PreferredFoot, &p.CreatedAt)
		return c, err
	})
	if out == nil {
		out = []domain.Connection{}
	}
	return out, err
}
