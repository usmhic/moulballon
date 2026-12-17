package store

import (
	"context"
	"errors"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/auth"
	"github.com/usmhic/moulballon/api/internal/domain"
)

const groupSelect = `
	SELECT g.id, g.name, g.description, g.owner_id, g.city_id,
		CASE WHEN m.user_id IS NOT NULL THEN g.invite_code END AS invite_code,
		(SELECT count(*) FROM group_members gm WHERE gm.group_id = g.id)::int AS members_count,
		m.role AS my_role, g.created_at
	FROM groups g
	LEFT JOIN group_members m ON m.group_id = g.id AND m.user_id = $1::uuid`

// CreateGroup creates a group owned by ownerID.
func (s *Store) CreateGroup(ctx context.Context, ownerID uuid.UUID, name, description string, cityID *string) (domain.Group, error) {
	var g domain.Group
	err := s.InTx(ctx, func(tx *Store) error {
		var id uuid.UUID
		var err error
		for range 5 { // retry on the (very unlikely) invite code collision
			if _, err = tx.db.Exec(ctx, "SAVEPOINT create_group"); err != nil {
				return err
			}
			err = tx.db.QueryRow(ctx, `
				INSERT INTO groups (name, description, owner_id, city_id, invite_code) VALUES ($1, $2, $3, $4, $5)
				RETURNING id`, name, description, ownerID, cityID, auth.RandomCode(8)).Scan(&id)
			if !isUniqueViolation(err) {
				break
			}
			if _, err = tx.db.Exec(ctx, "ROLLBACK TO SAVEPOINT create_group"); err != nil {
				return err
			}
		}
		if isFKViolation(err) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		if _, err := tx.db.Exec(ctx, `INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, 'owner')`, id, ownerID); err != nil {
			return err
		}
		g, err = tx.GroupByID(ctx, id, &ownerID)
		return err
	})
	return g, err
}

// GroupByID loads a group as seen by viewer.
func (s *Store) GroupByID(ctx context.Context, id uuid.UUID, viewer *uuid.UUID) (domain.Group, error) {
	return one[domain.Group](ctx, s.db, groupSelect+" WHERE g.id = $2", viewer, id)
}

// GroupByInviteCode finds a group from its invite code.
func (s *Store) GroupByInviteCode(ctx context.Context, code string, viewer *uuid.UUID) (domain.Group, error) {
	return one[domain.Group](ctx, s.db, groupSelect+" WHERE g.invite_code = upper($2)", viewer, code)
}

// UserGroups lists the groups a user belongs to.
func (s *Store) UserGroups(ctx context.Context, userID uuid.UUID) ([]domain.Group, error) {
	return many[domain.Group](ctx, s.db, groupSelect+" WHERE m.user_id IS NOT NULL ORDER BY g.name", userID)
}

// UpdateGroup applies a partial update.
func (s *Store) UpdateGroup(ctx context.Context, id uuid.UUID, viewer uuid.UUID, p *Patch) (domain.Group, error) {
	if !p.Empty() {
		sql, a := p.build("groups", "id", id, "")
		if _, err := s.db.Exec(ctx, sql, a...); err != nil {
			if isFKViolation(err) {
				return domain.Group{}, ErrNotFound
			}
			return domain.Group{}, err
		}
	}
	return s.GroupByID(ctx, id, &viewer)
}

// RegenerateInviteCode rotates a group's invite code (invalidating shared links).
func (s *Store) RegenerateInviteCode(ctx context.Context, id uuid.UUID) error {
	_, err := s.db.Exec(ctx, `UPDATE groups SET invite_code = $2, updated_at = now() WHERE id = $1`, id, auth.RandomCode(8))
	return err
}

// DeleteGroup deletes a group and its group-only games.
func (s *Store) DeleteGroup(ctx context.Context, id uuid.UUID) error {
	_, err := s.db.Exec(ctx, `DELETE FROM groups WHERE id = $1`, id)
	return err
}

// MemberRole returns the user's role in a group, or ErrNotFound.
func (s *Store) MemberRole(ctx context.Context, groupID, userID uuid.UUID) (string, error) {
	var role string
	err := s.db.QueryRow(ctx, `SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`, groupID, userID).Scan(&role)
	return role, mapErr(err)
}

// GroupMembers lists the members of a group.
func (s *Store) GroupMembers(ctx context.Context, groupID uuid.UUID) ([]domain.GroupMember, error) {
	return many[domain.GroupMember](ctx, s.db, `
		SELECT m.user_id, u.display_name, u.avatar_url, u.skill_level, u.positions, m.role, m.joined_at
		FROM group_members m JOIN users u ON u.id = m.user_id
		WHERE m.group_id = $1
		ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, u.display_name`, groupID)
}

// GroupMemberIDs returns member ids, optionally only those with given roles.
func (s *Store) GroupMemberIDs(ctx context.Context, groupID uuid.UUID, roles ...string) ([]uuid.UUID, error) {
	if len(roles) == 0 {
		roles = []string{domain.GroupRoleOwner, domain.GroupRoleAdmin, domain.GroupRoleMember}
	}
	return collectIDs(ctx, s.db, `SELECT user_id FROM group_members WHERE group_id = $1 AND role = ANY($2)`, groupID, roles)
}

// AddMember adds a user to a group. Returns ErrAlreadyMember when they already are.
func (s *Store) AddMember(ctx context.Context, groupID, userID uuid.UUID) error {
	tag, err := s.db.Exec(ctx, `INSERT INTO group_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, groupID, userID)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrAlreadyMember
	}
	// Any pending invitation is now moot.
	_, err = s.db.Exec(ctx, `UPDATE group_invitations SET status = 'accepted', responded_at = now()
		WHERE group_id = $1 AND invitee_id = $2 AND status = 'pending'`, groupID, userID)
	return err
}

// RemoveMember removes a member (the owner cannot be removed).
func (s *Store) RemoveMember(ctx context.Context, groupID, userID uuid.UUID) error {
	tag, err := s.db.Exec(ctx, `DELETE FROM group_members WHERE group_id = $1 AND user_id = $2 AND role <> 'owner'`, groupID, userID)
	if err == nil && tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return err
}

// SetMemberRole promotes/demotes a non-owner member.
func (s *Store) SetMemberRole(ctx context.Context, groupID, userID uuid.UUID, role string) error {
	tag, err := s.db.Exec(ctx, `UPDATE group_members SET role = $3 WHERE group_id = $1 AND user_id = $2 AND role <> 'owner'`, groupID, userID, role)
	if err == nil && tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return err
}

// ---------------------------------------------------------------------------
// Invitations
// ---------------------------------------------------------------------------

const invitationSelect = `
	SELECT i.id, i.group_id, g.name AS group_name, i.inviter_id, ur.display_name AS inviter_name,
		i.invitee_id, ue.display_name AS invitee_name, i.status, i.created_at
	FROM group_invitations i
	JOIN groups g ON g.id = i.group_id
	JOIN users ur ON ur.id = i.inviter_id
	JOIN users ue ON ue.id = i.invitee_id`

// CreateGroupInvitation invites a user into a group.
func (s *Store) CreateGroupInvitation(ctx context.Context, groupID, inviter, invitee uuid.UUID) (domain.GroupInvitation, error) {
	var inv domain.GroupInvitation
	err := s.InTx(ctx, func(tx *Store) error {
		if _, err := tx.MemberRole(ctx, groupID, invitee); err == nil {
			return ErrAlreadyMember
		} else if !errors.Is(err, ErrNotFound) {
			return err
		}
		var id uuid.UUID
		err := tx.db.QueryRow(ctx, `INSERT INTO group_invitations (group_id, inviter_id, invitee_id) VALUES ($1, $2, $3) RETURNING id`,
			groupID, inviter, invitee).Scan(&id)
		if isUniqueViolation(err) {
			return ErrAlreadyInvited
		}
		if isFKViolation(err) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		inv, err = one[domain.GroupInvitation](ctx, tx.db, invitationSelect+" WHERE i.id = $1", id)
		return err
	})
	return inv, err
}

// UserInvitations lists pending invitations for a user.
func (s *Store) UserInvitations(ctx context.Context, userID uuid.UUID) ([]domain.GroupInvitation, error) {
	return many[domain.GroupInvitation](ctx, s.db, invitationSelect+" WHERE i.invitee_id = $1 AND i.status = 'pending' ORDER BY i.created_at DESC", userID)
}

// GroupInvitations lists pending invitations of a group.
func (s *Store) GroupInvitations(ctx context.Context, groupID uuid.UUID) ([]domain.GroupInvitation, error) {
	return many[domain.GroupInvitation](ctx, s.db, invitationSelect+" WHERE i.group_id = $1 AND i.status = 'pending' ORDER BY i.created_at DESC", groupID)
}

// RespondInvitation accepts or declines an invitation addressed to userID.
func (s *Store) RespondInvitation(ctx context.Context, id, userID uuid.UUID, accept bool) (domain.GroupInvitation, error) {
	var inv domain.GroupInvitation
	err := s.InTx(ctx, func(tx *Store) error {
		status := "declined"
		if accept {
			status = "accepted"
		}
		var groupID uuid.UUID
		err := tx.db.QueryRow(ctx, `UPDATE group_invitations SET status = $3, responded_at = now()
			WHERE id = $1 AND invitee_id = $2 AND status = 'pending' RETURNING group_id`, id, userID, status).Scan(&groupID)
		if err != nil {
			return mapErr(err)
		}
		if accept {
			if err := tx.AddMember(ctx, groupID, userID); err != nil && !errors.Is(err, ErrAlreadyMember) {
				return err
			}
		}
		inv, err = one[domain.GroupInvitation](ctx, tx.db, invitationSelect+" WHERE i.id = $1", id)
		return err
	})
	return inv, err
}

// ---------------------------------------------------------------------------
// Recurring schedules
// ---------------------------------------------------------------------------

const scheduleCols = `id, group_id, created_by, title, weekday, start_minute, duration_minutes, format, skill_level,
	max_players, venue_id, location_name, lat, lng, city_id, timezone, active, created_at`

func withStartTime(list []domain.Schedule) []domain.Schedule {
	for i := range list {
		list[i].StartTime = domain.FormatHHMM(list[i].StartMinute)
	}
	return list
}

// CreateSchedule adds a recurring weekly game to a group.
func (s *Store) CreateSchedule(ctx context.Context, sc domain.Schedule) (domain.Schedule, error) {
	out, err := one[domain.Schedule](ctx, s.db, `
		INSERT INTO group_schedules (group_id, created_by, title, weekday, start_minute, duration_minutes, format,
			skill_level, max_players, venue_id, location_name, lat, lng, city_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
		RETURNING `+scheduleCols,
		sc.GroupID, sc.CreatedBy, sc.Title, sc.Weekday, sc.StartMinute, sc.DurationMinutes, sc.Format, sc.SkillLevel,
		sc.MaxPlayers, sc.VenueID, sc.LocationName, sc.Lat, sc.Lng, sc.CityID)
	if isFKViolation(err) {
		return out, ErrNotFound
	}
	out.StartTime = domain.FormatHHMM(out.StartMinute)
	return out, err
}

// GroupSchedules lists a group's schedules.
func (s *Store) GroupSchedules(ctx context.Context, groupID uuid.UUID) ([]domain.Schedule, error) {
	list, err := many[domain.Schedule](ctx, s.db, `SELECT `+scheduleCols+` FROM group_schedules WHERE group_id = $1 ORDER BY weekday, start_minute`, groupID)
	return withStartTime(list), err
}

// ActiveSchedules lists every active schedule (for the worker).
func (s *Store) ActiveSchedules(ctx context.Context) ([]domain.Schedule, error) {
	list, err := many[domain.Schedule](ctx, s.db, `SELECT `+scheduleCols+` FROM group_schedules WHERE active`)
	return withStartTime(list), err
}

// DeleteSchedule deletes a schedule; already generated games stay.
func (s *Store) DeleteSchedule(ctx context.Context, groupID, id uuid.UUID) error {
	tag, err := s.db.Exec(ctx, `DELETE FROM group_schedules WHERE id = $1 AND group_id = $2`, id, groupID)
	if err == nil && tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return err
}

// MaterializeSchedule creates the schedule's games for the given start times.
// Already existing occurrences are skipped. Returns the ids of the games created.
func (s *Store) MaterializeSchedule(ctx context.Context, sc domain.Schedule, starts []time.Time) ([]uuid.UUID, error) {
	var created []uuid.UUID
	for _, st := range starts {
		groupID, scheduleID := sc.GroupID, sc.ID
		id, err := s.CreateGame(ctx, NewGame{
			OrganizerID: sc.CreatedBy, Title: sc.Title, StartsAt: st, DurationMinutes: sc.DurationMinutes,
			Format: sc.Format, SkillLevel: sc.SkillLevel, MaxPlayers: sc.MaxPlayers, CityID: sc.CityID,
			VenueID: sc.VenueID, LocationName: sc.LocationName, Lat: sc.Lat, Lng: sc.Lng,
			Visibility: "group", GroupID: &groupID, ScheduleID: &scheduleID,
		})
		if errors.Is(err, ErrAlreadyJoined) {
			continue
		}
		if err != nil {
			return created, err
		}
		created = append(created, id)
	}
	return created, nil
}
