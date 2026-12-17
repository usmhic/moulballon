package api

import (
	"context"
	"errors"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
	"github.com/usmhic/moulballon/api/internal/store"
)

// ScheduleHorizon is how far ahead recurring games are generated.
const ScheduleHorizon = 14 * 24 * time.Hour

// groupAs loads the group of the request and checks the caller's role in it.
// With no roles given, any member is accepted. Admins may always read.
func (s *Server) groupAs(r *http.Request, roles ...string) (domain.Group, string, error) {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return domain.Group{}, "", err
	}
	me := principal(r)
	g, err := s.store.GroupByID(r.Context(), id, &me.UserID)
	if err != nil {
		return g, "", storeErr(err, "group")
	}
	role := deref(g.MyRole)
	switch {
	case role == "" && isAdmin(me) && (len(roles) == 0 || r.Method == http.MethodGet):
		return g, "", nil
	case role == "":
		return g, "", httpx.NotFound("group")
	case len(roles) > 0 && !slices.Contains(roles, role):
		return g, role, httpx.Forbidden()
	}
	return g, role, nil
}

var managers = []string{domain.GroupRoleOwner, domain.GroupRoleAdmin}

type groupReq struct {
	Name        *string `json:"name"`
	Description *string `json:"description"`
	CityID      *string `json:"cityId"`
}

func (s *Server) validateGroup(ctx context.Context, in *groupReq, create bool) domain.Problems {
	p := domain.Problems{}
	if create {
		p.Check(in.Name != nil, "name", domain.MsgRequired)
	}
	if in.Name != nil {
		*in.Name = strings.TrimSpace(*in.Name)
		p.Check(domain.LenBetween(*in.Name, 3, 60), "name", domain.MsgInvalid)
	}
	if in.Description != nil {
		*in.Description = strings.TrimSpace(*in.Description)
		p.Check(domain.LenBetween(*in.Description, 0, 500), "description", domain.MsgTooLong)
	}
	if in.CityID != nil && *in.CityID != "" {
		_, err := s.store.CityByID(ctx, *in.CityID)
		p.Check(err == nil, "cityId", domain.MsgInvalid)
	}
	return p
}

func (s *Server) createGroup(w http.ResponseWriter, r *http.Request) error {
	var in groupReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if err := httpx.Validation(s.validateGroup(r.Context(), &in, true)); err != nil {
		return err
	}
	var city *string
	if in.CityID != nil {
		city = nullable(*in.CityID)
	}
	g, err := s.store.CreateGroup(r.Context(), principal(r).UserID, *in.Name, deref(in.Description), city)
	if err != nil {
		return storeErr(err, "city")
	}
	httpx.JSON(w, http.StatusCreated, g)
	return nil
}

func (s *Server) getGroup(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, g)
	return nil
}

func (s *Server) updateGroup(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, managers...)
	if err != nil {
		return err
	}
	var in groupReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if err := httpx.Validation(s.validateGroup(r.Context(), &in, false)); err != nil {
		return err
	}
	patch := &store.Patch{}
	if in.Name != nil {
		patch.Set("name", *in.Name)
	}
	if in.Description != nil {
		patch.Set("description", *in.Description)
	}
	if in.CityID != nil {
		patch.Set("city_id", nullable(*in.CityID))
	}
	out, err := s.store.UpdateGroup(r.Context(), g.ID, principal(r).UserID, patch)
	if err != nil {
		return storeErr(err, "group")
	}
	httpx.JSON(w, 200, out)
	return nil
}

func (s *Server) deleteGroup(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, domain.GroupRoleOwner)
	if err != nil {
		return err
	}
	if err := s.store.DeleteGroup(r.Context(), g.ID); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) rotateInviteCode(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, managers...)
	if err != nil {
		return err
	}
	if err := s.store.RegenerateInviteCode(r.Context(), g.ID); err != nil {
		return err
	}
	me := principal(r)
	out, err := s.store.GroupByID(r.Context(), g.ID, &me.UserID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, out)
	return nil
}

func (s *Server) groupMembers(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r)
	if err != nil {
		return err
	}
	list, err := s.store.GroupMembers(r.Context(), g.ID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

type memberRoleReq struct {
	Role string `json:"role"`
}

func (s *Server) setMemberRole(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, domain.GroupRoleOwner)
	if err != nil {
		return err
	}
	userID, err := httpx.PathUUID(r, "userId")
	if err != nil {
		return err
	}
	var in memberRoleReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if in.Role != domain.GroupRoleAdmin && in.Role != domain.GroupRoleMember {
		return httpx.Validation(map[string]string{"role": domain.MsgInvalid})
	}
	if err := s.store.SetMemberRole(r.Context(), g.ID, userID, in.Role); err != nil {
		return storeErr(err, "member")
	}
	httpx.NoContent(w)
	return nil
}

// removeMember removes someone from a group. Members may remove themselves
// (leave); admins may remove members; the owner may remove anyone but themself.
func (s *Server) removeMember(w http.ResponseWriter, r *http.Request) error {
	g, role, err := s.groupAs(r)
	if err != nil {
		return err
	}
	userID, err := httpx.PathUUID(r, "userId")
	if err != nil {
		return err
	}
	me := principal(r)
	if userID == me.UserID && role == domain.GroupRoleOwner {
		return httpx.Conflict("owner_cannot_leave", "hand the group over or delete it instead")
	}
	if userID != me.UserID {
		target, err := s.store.MemberRole(r.Context(), g.ID, userID)
		if err != nil {
			return storeErr(err, "member")
		}
		allowed := role == domain.GroupRoleOwner || (role == domain.GroupRoleAdmin && target == domain.GroupRoleMember)
		if !allowed {
			return httpx.Forbidden()
		}
	}
	if err := s.store.RemoveMember(r.Context(), g.ID, userID); err != nil {
		return storeErr(err, "member")
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) groupInvitations(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, managers...)
	if err != nil {
		return err
	}
	list, err := s.store.GroupInvitations(r.Context(), g.ID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

type groupInviteReq struct {
	UserID uuid.UUID `json:"userId"`
}

func (s *Server) inviteToGroup(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, managers...)
	if err != nil {
		return err
	}
	var in groupInviteReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	me := principal(r)
	inv, err := s.store.CreateGroupInvitation(r.Context(), g.ID, me.UserID, in.UserID)
	if err != nil {
		return storeErr(err, "player")
	}
	s.notify(r.Context(), domain.NotifyGroupInvite, map[string]any{
		"invitationId": inv.ID, "groupId": g.ID, "groupName": g.Name, "inviterId": me.UserID, "inviterName": inv.InviterName,
	}, in.UserID)
	httpx.JSON(w, http.StatusCreated, inv)
	return nil
}

func (s *Server) groupGames(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r)
	if err != nil {
		return err
	}
	list, err := s.store.GroupGames(r.Context(), g.ID, viewer(r), 50)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

func (s *Server) groupSchedules(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r)
	if err != nil {
		return err
	}
	list, err := s.store.GroupSchedules(r.Context(), g.ID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

type scheduleReq struct {
	Title           string     `json:"title"`
	Weekday         int        `json:"weekday"`
	StartTime       string     `json:"startTime"`
	DurationMinutes int        `json:"durationMinutes"`
	Format          string     `json:"format"`
	SkillLevel      string     `json:"skillLevel"`
	MaxPlayers      int        `json:"maxPlayers"`
	VenueID         *uuid.UUID `json:"venueId"`
	LocationName    string     `json:"locationName"`
	Lat             *float64   `json:"lat"`
	Lng             *float64   `json:"lng"`
	CityID          string     `json:"cityId"`
}

func (s *Server) createSchedule(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, managers...)
	if err != nil {
		return err
	}
	var in scheduleReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	ctx := r.Context()
	in.Title = strings.TrimSpace(in.Title)
	in.LocationName = strings.TrimSpace(in.LocationName)
	if in.DurationMinutes == 0 {
		in.DurationMinutes = 60
	}
	if in.SkillLevel == "" {
		in.SkillLevel = "any"
	}
	if in.MaxPlayers == 0 {
		in.MaxPlayers = domain.FormatPlayers(in.Format)
	}
	p := domain.Problems{}
	p.Check(domain.LenBetween(in.Title, 3, 80), "title", domain.MsgInvalid)
	p.Check(in.Weekday >= 0 && in.Weekday <= 6, "weekday", domain.MsgRange)
	start, err := domain.ParseHHMM(in.StartTime)
	p.Check(err == nil && start < 24*60, "startTime", domain.MsgInvalid)
	p.Check(in.DurationMinutes >= 30 && in.DurationMinutes <= 240, "durationMinutes", domain.MsgRange)
	p.Check(domain.In(in.Format, domain.Formats), "format", domain.MsgInvalid)
	p.Check(domain.In(in.SkillLevel, domain.GameSkillLevels), "skillLevel", domain.MsgInvalid)
	p.Check(in.MaxPlayers >= 2 && in.MaxPlayers <= 30, "maxPlayers", domain.MsgRange)
	sc := domain.Schedule{
		GroupID: g.ID, CreatedBy: principal(r).UserID, Title: in.Title, Weekday: in.Weekday, StartMinute: start,
		DurationMinutes: in.DurationMinutes, Format: in.Format, SkillLevel: in.SkillLevel, MaxPlayers: in.MaxPlayers,
		LocationName: in.LocationName,
	}
	if in.VenueID != nil {
		v, err := s.store.VenueByID(ctx, *in.VenueID)
		p.Check(err == nil && v.Status == "published", "venueId", domain.MsgInvalid)
		sc.VenueID, sc.CityID, sc.Lat, sc.Lng = in.VenueID, v.CityID, v.Lat, v.Lng
		if sc.LocationName == "" {
			sc.LocationName = v.Name
		}
	} else {
		p.Check(in.Lat != nil && in.Lng != nil && domain.ValidLatLng(deref(in.Lat), deref(in.Lng)), "lat", domain.MsgRequired)
		_, err := s.store.CityByID(ctx, in.CityID)
		p.Check(err == nil, "cityId", domain.MsgInvalid)
		p.Check(in.LocationName != "", "locationName", domain.MsgRequired)
		sc.CityID, sc.Lat, sc.Lng = in.CityID, deref(in.Lat), deref(in.Lng)
	}
	p.Check(domain.LenBetween(sc.LocationName, 0, 120), "locationName", domain.MsgTooLong)
	if err := httpx.Validation(p); err != nil {
		return err
	}
	out, err := s.store.CreateSchedule(ctx, sc)
	if err != nil {
		return storeErr(err, "venue")
	}
	s.bg(func(ctx context.Context) {
		if err := MaterializeSchedule(ctx, s.store, out, s.now()); err != nil {
			s.log.ErrorContext(ctx, "materialize schedule", "schedule", out.ID, "err", err)
		}
	})
	httpx.JSON(w, http.StatusCreated, out)
	return nil
}

// MaterializeSchedule creates the schedule's upcoming games and tells the group.
// It is shared with the background worker.
func MaterializeSchedule(ctx context.Context, st *store.Store, sc domain.Schedule, now time.Time) error {
	starts := domain.NextOccurrences(sc.Weekday, sc.StartMinute, location(sc.Timezone), now.Add(time.Hour), now.Add(ScheduleHorizon))
	ids, err := st.MaterializeSchedule(ctx, sc, starts)
	if err != nil || len(ids) == 0 {
		return err
	}
	members, err := st.GroupMemberIDs(ctx, sc.GroupID)
	if err != nil {
		return err
	}
	for _, id := range ids {
		g, err := st.GameByID(ctx, id, nil)
		if err != nil {
			return err
		}
		if err := st.Notify(ctx, domain.NotifyGroupGameScheduled, gameData(g), without(members, sc.CreatedBy)...); err != nil {
			return err
		}
	}
	return nil
}

func (s *Server) deleteSchedule(w http.ResponseWriter, r *http.Request) error {
	g, _, err := s.groupAs(r, managers...)
	if err != nil {
		return err
	}
	id, err := httpx.PathUUID(r, "scheduleId")
	if err != nil {
		return err
	}
	if err := s.store.DeleteSchedule(r.Context(), g.ID, id); err != nil {
		return storeErr(err, "schedule")
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) previewInvite(w http.ResponseWriter, r *http.Request) error {
	me := principal(r)
	g, err := s.store.GroupByInviteCode(r.Context(), r.PathValue("code"), &me.UserID)
	if err != nil {
		return storeErr(err, "invite")
	}
	httpx.JSON(w, 200, g)
	return nil
}

func (s *Server) joinByInvite(w http.ResponseWriter, r *http.Request) error {
	me := principal(r)
	g, err := s.store.GroupByInviteCode(r.Context(), r.PathValue("code"), &me.UserID)
	if err != nil {
		return storeErr(err, "invite")
	}
	if err := s.store.AddMember(r.Context(), g.ID, me.UserID); err != nil {
		return storeErr(err, "group")
	}
	s.notifyGroupJoined(r, g.ID, g.Name, me.UserID)
	out, err := s.store.GroupByID(r.Context(), g.ID, &me.UserID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, out)
	return nil
}

func (s *Server) notifyGroupJoined(r *http.Request, groupID uuid.UUID, groupName string, userID uuid.UUID) {
	admins, err := s.store.GroupMemberIDs(r.Context(), groupID, managers...)
	if err != nil {
		s.log.ErrorContext(r.Context(), "group admins", "err", err)
		return
	}
	s.notify(r.Context(), domain.NotifyGroupJoined, map[string]any{
		"groupId": groupID, "groupName": groupName, "userId": userID, "userName": s.displayName(r, userID),
	}, without(admins, userID)...)
}

func (s *Server) myGroups(w http.ResponseWriter, r *http.Request) error {
	list, err := s.store.UserGroups(r.Context(), principal(r).UserID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

func (s *Server) myInvitations(w http.ResponseWriter, r *http.Request) error {
	list, err := s.store.UserInvitations(r.Context(), principal(r).UserID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

func (s *Server) respondInvitation(w http.ResponseWriter, r *http.Request, accept bool) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	me := principal(r)
	inv, err := s.store.RespondInvitation(r.Context(), id, me.UserID, accept)
	if errors.Is(err, store.ErrNotFound) {
		return httpx.NotFound("invitation")
	}
	if err != nil {
		return err
	}
	if accept {
		s.notifyGroupJoined(r, inv.GroupID, inv.GroupName, me.UserID)
	}
	httpx.JSON(w, 200, inv)
	return nil
}

func (s *Server) acceptInvitation(w http.ResponseWriter, r *http.Request) error {
	return s.respondInvitation(w, r, true)
}

func (s *Server) declineInvitation(w http.ResponseWriter, r *http.Request) error {
	return s.respondInvitation(w, r, false)
}
