package store

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
)

// Notify stores an in-app notification for each user (duplicates in users are ignored).
func (s *Store) Notify(ctx context.Context, kind string, data map[string]any, users ...uuid.UUID) error {
	if len(users) == 0 {
		return nil
	}
	raw, err := json.Marshal(data)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(ctx, `
		INSERT INTO notifications (user_id, kind, data)
		SELECT DISTINCT unnest($1::uuid[]), $2::text, $3::jsonb`, users, kind, raw)
	return err
}

// ListNotifications lists a user's notifications, newest first.
func (s *Store) ListNotifications(ctx context.Context, userID uuid.UUID, unreadOnly bool, limit, offset int) ([]domain.Notification, error) {
	return many[domain.Notification](ctx, s.db, `
		SELECT id, kind, data, read_at, created_at FROM notifications
		WHERE user_id = $1 AND (read_at IS NULL OR NOT $2)
		ORDER BY created_at DESC LIMIT $3 OFFSET $4`, userID, unreadOnly, limit+1, offset)
}

// UnreadCount counts unread notifications.
func (s *Store) UnreadCount(ctx context.Context, userID uuid.UUID) (int, error) {
	var n int
	err := s.db.QueryRow(ctx, `SELECT count(*) FROM notifications WHERE user_id = $1 AND read_at IS NULL`, userID).Scan(&n)
	return n, err
}

// MarkNotificationsRead marks the given notifications (or all when ids is empty) as read.
func (s *Store) MarkNotificationsRead(ctx context.Context, userID uuid.UUID, ids []uuid.UUID) error {
	_, err := s.db.Exec(ctx, `
		UPDATE notifications SET read_at = now()
		WHERE user_id = $1 AND read_at IS NULL AND (cardinality($2::uuid[]) = 0 OR id = ANY($2))`, userID, ids)
	return err
}

// UpsertDevice registers a push token for a user.
func (s *Store) UpsertDevice(ctx context.Context, userID uuid.UUID, platform, token string) error {
	_, err := s.db.Exec(ctx, `
		INSERT INTO devices (user_id, platform, token) VALUES ($1, $2, $3)
		ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, last_seen_at = now()`,
		userID, platform, token)
	return err
}

// DeleteDevice unregisters a push token.
func (s *Store) DeleteDevice(ctx context.Context, userID uuid.UUID, token string) error {
	_, err := s.db.Exec(ctx, `DELETE FROM devices WHERE user_id = $1 AND token = $2`, userID, token)
	return err
}

// PushJob is a notification to deliver to a user's devices.
type PushJob struct {
	NotificationID uuid.UUID
	UserID         uuid.UUID
	Kind           string
	Data           json.RawMessage
	Locale         string
	Tokens         []string
	Platforms      []string
}

// ClaimPushJobs marks up to limit unpushed notifications as pushed and returns
// them with the recipients' device tokens.
func (s *Store) ClaimPushJobs(ctx context.Context, limit int) ([]PushJob, error) {
	rows, err := s.db.Query(ctx, `
		WITH claimed AS (
			UPDATE notifications SET pushed_at = now()
			WHERE id IN (SELECT id FROM notifications WHERE pushed_at IS NULL ORDER BY created_at LIMIT $1 FOR UPDATE SKIP LOCKED)
			RETURNING id, user_id, kind, data
		)
		SELECT c.id, c.user_id, c.kind, c.data, u.locale,
			COALESCE(array_agg(d.token) FILTER (WHERE d.token IS NOT NULL), '{}'),
			COALESCE(array_agg(d.platform) FILTER (WHERE d.token IS NOT NULL), '{}')
		FROM claimed c JOIN users u ON u.id = c.user_id LEFT JOIN devices d ON d.user_id = c.user_id
		GROUP BY c.id, c.user_id, c.kind, c.data, u.locale`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var jobs []PushJob
	for rows.Next() {
		var j PushJob
		if err := rows.Scan(&j.NotificationID, &j.UserID, &j.Kind, &j.Data, &j.Locale, &j.Tokens, &j.Platforms); err != nil {
			return nil, err
		}
		jobs = append(jobs, j)
	}
	return jobs, rows.Err()
}

// ErrOwnsVenues is returned when deleting an account that still owns venues.
var ErrOwnsVenues = fmt.Errorf("store: account still owns venues")

// DeleteAccount anonymises a user: personal data is erased, future commitments are
// cancelled and memberships removed, while history others depend on is kept.
func (s *Store) DeleteAccount(ctx context.Context, userID uuid.UUID, placeholderHash string) error {
	return s.InTx(ctx, func(tx *Store) error {
		var venues int
		if err := tx.db.QueryRow(ctx, `SELECT count(*) FROM venues WHERE owner_id = $1 AND status <> 'suspended'`, userID).Scan(&venues); err != nil {
			return err
		}
		if venues > 0 {
			return ErrOwnsVenues
		}
		stmts := []string{
			`UPDATE bookings SET status = 'cancelled', cancelled_at = now(), cancelled_by = $1, cancel_reason = 'account deleted', updated_at = now()
			   WHERE booker_id = $1 AND status IN ('pending_payment', 'confirmed') AND starts_at > now()`,
			`UPDATE games SET status = 'cancelled', updated_at = now() WHERE organizer_id = $1 AND status = 'open' AND starts_at > now()`,
			`DELETE FROM game_participants gp USING games g WHERE gp.game_id = g.id AND gp.user_id = $1 AND g.starts_at > now()`,
			// Hand group ownership to the longest-standing admin/member, or delete empty groups.
			`UPDATE group_members m SET role = 'owner' FROM (
			   SELECT DISTINCT ON (gm.group_id) gm.group_id, gm.user_id FROM group_members gm
			   JOIN groups g ON g.id = gm.group_id AND g.owner_id = $1
			   WHERE gm.user_id <> $1 ORDER BY gm.group_id, gm.role = 'admin' DESC, gm.joined_at) heir
			 WHERE m.group_id = heir.group_id AND m.user_id = heir.user_id`,
			`UPDATE groups g SET owner_id = m.user_id, updated_at = now() FROM group_members m
			   WHERE g.owner_id = $1 AND m.group_id = g.id AND m.role = 'owner' AND m.user_id <> $1`,
			`DELETE FROM groups WHERE owner_id = $1`,
			`DELETE FROM group_members WHERE user_id = $1`,
			`DELETE FROM group_invitations WHERE invitee_id = $1 OR inviter_id = $1`,
			`UPDATE group_schedules SET active = false WHERE created_by = $1`,
			`DELETE FROM connections WHERE requester_id = $1 OR addressee_id = $1`,
			`DELETE FROM endorsements WHERE endorser_id = $1 OR endorsee_id = $1`,
			`DELETE FROM devices WHERE user_id = $1`,
			`DELETE FROM notifications WHERE user_id = $1`,
			`UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
		}
		for _, q := range stmts {
			if _, err := tx.db.Exec(ctx, q, userID); err != nil {
				return err
			}
		}
		_, err := tx.db.Exec(ctx, `
			UPDATE users SET email = 'deleted-' || id || '@deleted.invalid', password_hash = $2,
				display_name = 'Deleted player', phone = NULL, bio = '', avatar_url = NULL, positions = '{}',
				preferred_foot = NULL, experience_years = 0, updated_at = now()
			WHERE id = $1`, userID, placeholderHash)
		return err
	})
}
