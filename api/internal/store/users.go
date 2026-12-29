package store

import (
	"context"
	"errors"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/usmhic/moulballon/api/internal/domain"
)

const userCols = `id, email, display_name, role, phone, bio, avatar_url, city_id, locale, positions,
	skill_level, experience_years, preferred_foot, created_at, password_hash, suspended_at IS NOT NULL AS suspended`

const playerCols = `u.id, u.display_name, u.avatar_url, u.city_id, u.bio, u.role, u.positions, u.skill_level,
	u.experience_years, u.preferred_foot, u.created_at`

// NewUser is the input for creating an account.
type NewUser struct {
	Email        string
	PasswordHash string
	DisplayName  string
	Role         string
	CityID       *string
	Locale       string
}

// CreateUser inserts a new account.
func (s *Store) CreateUser(ctx context.Context, n NewUser) (domain.User, error) {
	u, err := one[domain.User](ctx, s.db, `
		INSERT INTO users (email, password_hash, display_name, role, city_id, locale)
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING `+userCols, n.Email, n.PasswordHash, n.DisplayName, n.Role, n.CityID, n.Locale)
	if isUniqueViolation(err) {
		return u, ErrEmailTaken
	}
	return u, err
}

// UserByEmail looks up an account by e-mail (case-insensitive).
func (s *Store) UserByEmail(ctx context.Context, email string) (domain.User, error) {
	return one[domain.User](ctx, s.db, `SELECT `+userCols+` FROM users WHERE email = $1`, email)
}

// UserByID looks up an account by id.
func (s *Store) UserByID(ctx context.Context, id uuid.UUID) (domain.User, error) {
	return one[domain.User](ctx, s.db, `SELECT `+userCols+` FROM users WHERE id = $1`, id)
}

// UpdateUser applies a partial update to an account.
func (s *Store) UpdateUser(ctx context.Context, id uuid.UUID, p *Patch) (domain.User, error) {
	if p.Empty() {
		return s.UserByID(ctx, id)
	}
	sql, a := p.build("users", "id", id, "")
	return one[domain.User](ctx, s.db, sql+" RETURNING "+userCols, a...)
}

// SetPassword replaces an account's password hash.
func (s *Store) SetPassword(ctx context.Context, id uuid.UUID, hash string) error {
	_, err := s.db.Exec(ctx, `UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1`, id, hash)
	return err
}

// UserExists reports whether an account exists.
func (s *Store) UserExists(ctx context.Context, id uuid.UUID) (bool, error) {
	var ok bool
	err := s.db.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM users WHERE id = $1)`, id).Scan(&ok)
	return ok, err
}

// ---------------------------------------------------------------------------
// Refresh tokens & password resets
// ---------------------------------------------------------------------------

// CreateRefreshToken stores a new refresh token (hash only) in a token family.
func (s *Store) CreateRefreshToken(ctx context.Context, userID, familyID uuid.UUID, hash []byte, expiresAt time.Time, userAgent string) error {
	_, err := s.db.Exec(ctx, `
		INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at, user_agent)
		VALUES ($1, $2, $3, $4, $5)`, userID, familyID, hash, expiresAt, truncate(userAgent, 255))
	return err
}

// RefreshReuseGrace is how long a rotated refresh token is answered with a
// plain "invalid token" instead of being treated as stolen.
var RefreshReuseGrace = 30 * time.Second

// RotateRefreshToken exchanges a valid refresh token for a new one in the same family.
// Presenting an already-rotated token revokes the whole family (theft detection).
func (s *Store) RotateRefreshToken(ctx context.Context, oldHash, newHash []byte, expiresAt time.Time, userAgent string) (domain.User, error) {
	var user domain.User
	reuse := false
	err := s.InTx(ctx, func(tx *Store) error {
		var id, userID, familyID uuid.UUID
		var exp time.Time
		var revokedAt *time.Time
		err := tx.db.QueryRow(ctx, `
			SELECT id, user_id, family_id, expires_at, revoked_at FROM refresh_tokens
			WHERE token_hash = $1 FOR UPDATE`, oldHash).Scan(&id, &userID, &familyID, &exp, &revokedAt)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrInvalidToken
		}
		if err != nil {
			return err
		}
		if revokedAt != nil {
			// A token rotated seconds ago is most likely a retry after a lost
			// response or two parallel requests, not theft: refuse it without
			// revoking the session.
			if time.Since(*revokedAt) < RefreshReuseGrace {
				return ErrInvalidToken
			}
			reuse = true
			_, err = tx.db.Exec(ctx, `UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1 AND revoked_at IS NULL`, familyID)
			return err
		}
		if time.Now().After(exp) {
			return ErrInvalidToken
		}
		var newID uuid.UUID
		if err := tx.db.QueryRow(ctx, `
			INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at, user_agent)
			VALUES ($1, $2, $3, $4, $5) RETURNING id`, userID, familyID, newHash, expiresAt, truncate(userAgent, 255)).Scan(&newID); err != nil {
			return err
		}
		if _, err := tx.db.Exec(ctx, `UPDATE refresh_tokens SET revoked_at = now(), replaced_by = $2 WHERE id = $1`, id, newID); err != nil {
			return err
		}
		user, err = tx.UserByID(ctx, userID)
		return err
	})
	if err == nil && reuse {
		return user, ErrTokenReuse
	}
	return user, err
}

// RevokeRefreshFamily revokes the session a refresh token belongs to (logout).
func (s *Store) RevokeRefreshFamily(ctx context.Context, hash []byte) error {
	_, err := s.db.Exec(ctx, `
		UPDATE refresh_tokens SET revoked_at = now()
		WHERE family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = $1) AND revoked_at IS NULL`, hash)
	return err
}

// RevokeAllRefreshTokens logs a user out everywhere.
func (s *Store) RevokeAllRefreshTokens(ctx context.Context, userID uuid.UUID) error {
	_, err := s.db.Exec(ctx, `UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`, userID)
	return err
}

// CreatePasswordReset stores a password reset token hash.
func (s *Store) CreatePasswordReset(ctx context.Context, userID uuid.UUID, hash []byte, expiresAt time.Time) error {
	_, err := s.db.Exec(ctx, `INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`, hash, userID, expiresAt)
	return err
}

// ConsumePasswordReset marks a reset token used and returns its user.
func (s *Store) ConsumePasswordReset(ctx context.Context, hash []byte) (uuid.UUID, error) {
	var id uuid.UUID
	err := s.db.QueryRow(ctx, `
		UPDATE password_resets SET used_at = now()
		WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
		RETURNING user_id`, hash).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return id, ErrInvalidToken
	}
	return id, err
}

// CleanupTokens deletes expired refresh tokens and password resets.
func (s *Store) CleanupTokens(ctx context.Context) error {
	_, err := s.db.Exec(ctx, `DELETE FROM refresh_tokens WHERE expires_at < now() - interval '7 days'`)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(ctx, `DELETE FROM password_resets WHERE expires_at < now() - interval '1 day'`)
	return err
}

// ---------------------------------------------------------------------------
// Cities
// ---------------------------------------------------------------------------

const cityColumns = `c.id, c.region_id, c.name, c.name_fr, c.name_ar, c.lat, c.lng, c.active, r.country_code`

// ListCities lists cities, optionally only active ones.
func (s *Store) ListCities(ctx context.Context, activeOnly bool) ([]domain.City, error) {
	return many[domain.City](ctx, s.db, `
		SELECT `+cityColumns+` FROM cities c JOIN regions r ON r.id = c.region_id
		WHERE c.active OR NOT $1 ORDER BY c.sort, c.name`, activeOnly)
}

// CityByID returns one city.
func (s *Store) CityByID(ctx context.Context, id string) (domain.City, error) {
	return one[domain.City](ctx, s.db, `
		SELECT `+cityColumns+` FROM cities c JOIN regions r ON r.id = c.region_id WHERE c.id = $1`, id)
}

// SetCityActive enables or disables a city.
func (s *Store) SetCityActive(ctx context.Context, id string, active bool) (domain.City, error) {
	return one[domain.City](ctx, s.db, `
		UPDATE cities c SET active = $2 FROM regions r WHERE c.id = $1 AND r.id = c.region_id
		RETURNING `+cityColumns, id, active)
}

// truncate shortens s to at most n bytes without splitting a UTF-8 sequence.
func truncate(s string, n int) string {
	if len(s) <= n {
		return s
	}
	for n > 0 && !utf8.RuneStart(s[n]) {
		n--
	}
	return s[:n]
}
