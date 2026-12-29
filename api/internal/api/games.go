package api

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
	"github.com/usmhic/moulballon/api/internal/store"
)

func (s *Server) searchGames(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	f := store.GameFilter{
		Viewer:     viewer(r),
		Lat:        q.Float("lat"),
		Lng:        q.Float("lng"),
		RadiusKm:   float64(q.Int("radiusKm", 15, 1, 200)),
		CityID:     q.Str("cityId"),
		From:       q.Time("from"),
		To:         q.Time("to"),
		Format:     q.OneOf("format", domain.Formats...),
		SkillLevel: q.OneOf("skillLevel", domain.SkillLevels...),
		OnlyOpen:   q.Str("hideFull") == "true",
		Limit:      limit,
		Offset:     offset,
	}
	if err := q.Err(); err != nil {
		return err
	}
	if err := checkCoords(f.Lat, f.Lng); err != nil {
		return err
	}
	rows, err := s.store.SearchGames(r.Context(), f)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

type gameReq struct {
	Title               *string     `json:"title"`
	Description         *string     `json:"description"`
	StartsAt            *time.Time  `json:"startsAt"`
	DurationMinutes     *int        `json:"durationMinutes"`
	Format              *string     `json:"format"`
	SkillLevel          *string     `json:"skillLevel"`
	MaxPlayers          *int        `json:"maxPlayers"`
	CityID              *string     `json:"cityId"`
	VenueID             *uuid.UUID  `json:"venueId"`
	BookingID           *uuid.UUID  `json:"bookingId"`
	LocationName        *string     `json:"locationName"`
	Lat                 *float64    `json:"lat"`
	Lng                 *float64    `json:"lng"`
	Visibility          *string     `json:"visibility"`
	GroupID             *uuid.UUID  `json:"groupId"`
	PricePerPlayerCents *int        `json:"pricePerPlayerCents"`
	Invite              []uuid.UUID `json:"invite"`
}

func (s *Server) checkGameFields(in *gameReq, p domain.Problems) {
	if in.Title != nil {
		*in.Title = strings.TrimSpace(*in.Title)
		p.Check(domain.LenBetween(*in.Title, 3, 80), "title", domain.MsgInvalid)
	}
	if in.Description != nil {
		*in.Description = strings.TrimSpace(*in.Description)
		p.Check(domain.LenBetween(*in.Description, 0, 1000), "description", domain.MsgTooLong)
	}
	if in.StartsAt != nil {
		now := s.now()
		p.Check(in.StartsAt.After(now.Add(10*time.Minute)) && in.StartsAt.Before(now.AddDate(0, 0, 90)), "startsAt", domain.MsgRange)
	}
	if in.DurationMinutes != nil {
		p.Check(*in.DurationMinutes >= 30 && *in.DurationMinutes <= 240, "durationMinutes", domain.MsgRange)
	}
	if in.Format != nil {
		p.Check(domain.In(*in.Format, domain.Formats), "format", domain.MsgInvalid)
	}
	if in.SkillLevel != nil {
		p.Check(domain.In(*in.SkillLevel, domain.GameSkillLevels), "skillLevel", domain.MsgInvalid)
	}
	if in.MaxPlayers != nil {
		p.Check(*in.MaxPlayers >= 2 && *in.MaxPlayers <= 30, "maxPlayers", domain.MsgRange)
	}
	if in.LocationName != nil {
		*in.LocationName = strings.TrimSpace(*in.LocationName)
		p.Check(domain.LenBetween(*in.LocationName, 0, 120), "locationName", domain.MsgTooLong)
	}
	if in.PricePerPlayerCents != nil {
		p.Check(*in.PricePerPlayerCents >= 0 && *in.PricePerPlayerCents <= 100_000, "pricePerPlayerCents", domain.MsgRange)
	}
	if in.Visibility != nil {
		p.Check(domain.In(*in.Visibility, domain.GameVisibilities), "visibility", domain.MsgInvalid)
	}
}

func (s *Server) createGame(w http.ResponseWriter, r *http.Request) error {
	var in gameReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	ctx := r.Context()
	me := principal(r)
	p := domain.Problems{}

	n := store.NewGame{OrganizerID: me.UserID, DurationMinutes: 60, SkillLevel: "any", Visibility: "public"}

	// Where and when: from a booking, from a venue, or a free location.
	switch {
	case in.BookingID != nil:
		b, err := s.store.BookingByID(ctx, *in.BookingID)
		if err != nil || b.BookerID != me.UserID ||
			(b.Status != domain.BookingConfirmed && b.Status != domain.BookingPendingPayment) {
			p.Check(false, "bookingId", domain.MsgInvalid)
			break
		}
		v, err := s.store.VenueByID(ctx, b.VenueID)
		if err != nil {
			return err
		}
		n.BookingID, n.VenueID = &b.ID, &v.ID
		n.StartsAt, n.DurationMinutes = b.StartsAt, int(b.EndsAt.Sub(b.StartsAt).Minutes())
		n.CityID, n.Lat, n.Lng, n.LocationName = v.CityID, v.Lat, v.Lng, v.Name
		n.Format = b.PitchFormat
		in.StartsAt, in.DurationMinutes = nil, nil // taken from the booking
	case in.VenueID != nil:
		v, err := s.store.VenueByID(ctx, *in.VenueID)
		if err != nil || v.Status != "published" {
			p.Check(false, "venueId", domain.MsgInvalid)
			break
		}
		n.VenueID = &v.ID
		n.CityID, n.Lat, n.Lng, n.LocationName = v.CityID, v.Lat, v.Lng, v.Name
	default:
		p.Check(in.Lat != nil && in.Lng != nil && domain.ValidLatLng(deref(in.Lat), deref(in.Lng)), "lat", domain.MsgRequired)
		p.Check(in.CityID != nil, "cityId", domain.MsgRequired)
		p.Check(in.LocationName != nil && *in.LocationName != "", "locationName", domain.MsgRequired)
		if in.CityID != nil {
			_, err := s.store.CityByID(ctx, *in.CityID)
			p.Check(err == nil, "cityId", domain.MsgInvalid)
			n.CityID = *in.CityID
		}
		n.Lat, n.Lng = deref(in.Lat), deref(in.Lng)
	}
	if n.BookingID == nil {
		p.Check(in.StartsAt != nil, "startsAt", domain.MsgRequired)
		p.Check(in.Format != nil, "format", domain.MsgRequired)
	}
	p.Check(in.Title != nil, "title", domain.MsgRequired)
	s.checkGameFields(&in, p)

	if in.Title != nil {
		n.Title = *in.Title
	}
	n.Description = deref(in.Description)
	if in.StartsAt != nil {
		n.StartsAt = in.StartsAt.UTC()
	}
	if in.DurationMinutes != nil {
		n.DurationMinutes = *in.DurationMinutes
	}
	if in.Format != nil {
		n.Format = *in.Format
	}
	if in.SkillLevel != nil {
		n.SkillLevel = *in.SkillLevel
	}
	if in.LocationName != nil && *in.LocationName != "" {
		n.LocationName = *in.LocationName
	}
	n.PricePerPlayerCents = deref(in.PricePerPlayerCents)
	n.MaxPlayers = domain.FormatPlayers(n.Format)
	if in.MaxPlayers != nil {
		n.MaxPlayers = *in.MaxPlayers
	}
	if in.Visibility != nil {
		n.Visibility = *in.Visibility
	}
	if n.Visibility == "group" {
		p.Check(in.GroupID != nil, "groupId", domain.MsgRequired)
	}
	if in.GroupID != nil {
		if _, err := s.store.MemberRole(ctx, *in.GroupID, me.UserID); err != nil {
			p.Check(false, "groupId", domain.MsgInvalid)
		}
		n.GroupID = in.GroupID
	}
	p.Check(len(in.Invite) <= 50, "invite", domain.MsgRange)
	if err := httpx.Validation(p); err != nil {
		return err
	}

	id, err := s.store.CreateGame(ctx, n)
	if err != nil {
		return storeErr(err, "game")
	}
	g, err := s.store.GameByID(ctx, id, &me.UserID)
	if err != nil {
		return err
	}
	if g.GroupID != nil && g.Visibility == "group" {
		if ids, err := s.store.GroupMemberIDs(ctx, *g.GroupID); err == nil {
			s.notify(ctx, domain.NotifyGroupGameScheduled, gameData(g), without(ids, me.UserID)...)
		}
	}
	if len(in.Invite) > 0 {
		s.invite(ctx, g, me.UserID, in.Invite)
	}
	return s.writeGame(w, r, http.StatusCreated, g)
}

func gameData(g domain.Game) map[string]any {
	d := map[string]any{"gameId": g.ID, "title": g.Title, "startsAt": g.StartsAt, "locationName": g.LocationName}
	if g.GroupName != nil {
		d["groupName"] = *g.GroupName
	}
	return d
}

func (s *Server) writeGame(w http.ResponseWriter, r *http.Request, status int, g domain.Game) error {
	parts, err := s.store.GameParticipants(r.Context(), g.ID)
	if err != nil {
		return err
	}
	httpx.JSON(w, status, domain.GameDetail{Game: g, Participants: parts})
	return nil
}

// visibleGame loads a game if the caller may see it.
func (s *Server) visibleGame(r *http.Request) (domain.Game, error) {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return domain.Game{}, err
	}
	v := viewer(r)
	g, err := s.store.GameByID(r.Context(), id, v)
	if err != nil {
		return g, storeErr(err, "game")
	}
	if g.Visibility == "public" {
		return g, nil
	}
	if v != nil {
		p, _ := principalOK(r)
		if g.OrganizerID == *v || g.MyStatus != nil || isAdmin(p) {
			return g, nil
		}
		if g.Visibility == "group" && g.GroupID != nil {
			if _, err := s.store.MemberRole(r.Context(), *g.GroupID, *v); err == nil {
				return g, nil
			}
		}
	}
	return g, httpx.NotFound("game")
}

func (s *Server) getGame(w http.ResponseWriter, r *http.Request) error {
	g, err := s.visibleGame(r)
	if err != nil {
		return err
	}
	return s.writeGame(w, r, 200, g)
}

// organizedGame loads a game the caller organises (or administers).
func (s *Server) organizedGame(r *http.Request) (domain.Game, error) {
	g, err := s.visibleGame(r)
	if err != nil {
		return g, err
	}
	me := principal(r)
	if g.OrganizerID != me.UserID && !isAdmin(me) {
		return g, httpx.Forbidden()
	}
	return g, nil
}

func (s *Server) updateGame(w http.ResponseWriter, r *http.Request) error {
	g, err := s.organizedGame(r)
	if err != nil {
		return err
	}
	var in gameReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	p := domain.Problems{}
	p.Check(in.CityID == nil && in.VenueID == nil && in.BookingID == nil && in.GroupID == nil && in.Invite == nil,
		"game", "immutable_fields")
	if g.BookingID != nil {
		p.Check(in.StartsAt == nil && in.DurationMinutes == nil, "startsAt", "fixed_by_booking")
	}
	s.checkGameFields(&in, p)
	if in.MaxPlayers != nil {
		p.Check(*in.MaxPlayers >= g.PlayersCount, "maxPlayers", "below_players_count")
	}
	if in.Visibility != nil && *in.Visibility == "group" {
		p.Check(g.GroupID != nil, "visibility", domain.MsgInvalid)
	}
	if (in.Lat == nil) != (in.Lng == nil) || (in.Lat != nil && !domain.ValidLatLng(*in.Lat, *in.Lng)) {
		p.Check(false, "lat", domain.MsgInvalid)
	}
	if err := httpx.Validation(p); err != nil {
		return err
	}
	patch := &store.Patch{}
	setIf := func(col string, ok bool, v any) {
		if ok {
			patch.Set(col, v)
		}
	}
	setIf("title", in.Title != nil, deref(in.Title))
	setIf("description", in.Description != nil, deref(in.Description))
	setIf("starts_at", in.StartsAt != nil, deref(in.StartsAt))
	setIf("duration_minutes", in.DurationMinutes != nil, deref(in.DurationMinutes))
	setIf("format", in.Format != nil, deref(in.Format))
	setIf("skill_level", in.SkillLevel != nil, deref(in.SkillLevel))
	setIf("max_players", in.MaxPlayers != nil, deref(in.MaxPlayers))
	setIf("location_name", in.LocationName != nil, deref(in.LocationName))
	setIf("lat", in.Lat != nil, deref(in.Lat))
	setIf("lng", in.Lng != nil, deref(in.Lng))
	setIf("visibility", in.Visibility != nil, deref(in.Visibility))
	setIf("price_per_player_cents", in.PricePerPlayerCents != nil, deref(in.PricePerPlayerCents))
	if in.StartsAt != nil {
		patch.Set("reminder_sent_at", nil) // remind again for the new time
	}
	update := func(tx *store.Store) error { return tx.UpdateGame(r.Context(), g.ID, patch) }
	if overrides(r, g.OrganizerID) {
		err = s.adminDo(r, domain.ActionGameEdited, g.ID.String(), g.Title, "", update)
	} else {
		err = update(s.store)
	}
	if err != nil {
		return storeErr(err, "game")
	}
	me := principal(r)
	out, err := s.store.GameByID(r.Context(), g.ID, &me.UserID)
	if err != nil {
		return err
	}
	return s.writeGame(w, r, 200, out)
}

func (s *Server) cancelGame(w http.ResponseWriter, r *http.Request) error {
	g, err := s.organizedGame(r)
	if err != nil {
		return err
	}
	var ids []uuid.UUID
	cancel := func(tx *store.Store) (err error) {
		ids, err = tx.CancelGame(r.Context(), g.ID)
		return err
	}
	if overrides(r, g.OrganizerID) {
		err = s.adminDo(r, domain.ActionGameCancelled, g.ID.String(), g.Title, "", cancel)
	} else {
		err = cancel(s.store)
	}
	if err != nil {
		return storeErr(err, "game")
	}
	s.notify(r.Context(), domain.NotifyGameCancelled, gameData(g), without(ids, principal(r).UserID)...)
	httpx.NoContent(w)
	return nil
}

func (s *Server) joinGame(w http.ResponseWriter, r *http.Request) error {
	g, err := s.visibleGame(r)
	if err != nil {
		return err
	}
	me := principal(r)
	status, err := s.store.JoinGame(r.Context(), g.ID, me.UserID)
	if err != nil {
		return storeErr(err, "game")
	}
	data := gameData(g)
	data["userId"], data["userName"], data["status"] = me.UserID, s.displayName(r, me.UserID), status
	s.notify(r.Context(), domain.NotifyGameJoined, data, g.OrganizerID)
	out, err := s.store.GameByID(r.Context(), g.ID, &me.UserID)
	if err != nil {
		return err
	}
	return s.writeGame(w, r, 200, out)
}

func (s *Server) leaveGame(w http.ResponseWriter, r *http.Request) error {
	g, err := s.visibleGame(r)
	if err != nil {
		return err
	}
	me := principal(r)
	promoted, err := s.store.LeaveGame(r.Context(), g.ID, me.UserID)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			return httpx.Conflict("not_participating", "you are not in this game")
		}
		return storeErr(err, "game")
	}
	data := gameData(g)
	data["userId"], data["userName"] = me.UserID, s.displayName(r, me.UserID)
	s.notify(r.Context(), domain.NotifyGameLeft, data, g.OrganizerID)
	if promoted != nil {
		s.notify(r.Context(), domain.NotifyGamePromoted, gameData(g), *promoted)
	}
	httpx.NoContent(w)
	return nil
}

type inviteReq struct {
	UserIDs []uuid.UUID `json:"userIds"`
}

func (s *Server) inviteToGame(w http.ResponseWriter, r *http.Request) error {
	g, err := s.visibleGame(r)
	if err != nil {
		return err
	}
	var in inviteReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if len(in.UserIDs) == 0 || len(in.UserIDs) > 50 {
		return httpx.Validation(map[string]string{"userIds": domain.MsgRange})
	}
	me := principal(r)
	if g.OrganizerID != me.UserID && (g.MyStatus == nil || *g.MyStatus != domain.ParticipantJoined) {
		return &httpx.Error{Status: 403, Code: "participants_only", Message: "only players of this game can invite"}
	}
	if g.Status != "open" {
		return storeErr(store.ErrGameClosed, "game")
	}
	invited := s.invite(r.Context(), g, me.UserID, in.UserIDs)
	httpx.JSON(w, 200, map[string]any{"invited": invited})
	return nil
}

func (s *Server) invite(ctx context.Context, g domain.Game, inviter uuid.UUID, users []uuid.UUID) []uuid.UUID {
	ids, err := s.store.InviteToGame(ctx, g.ID, inviter, without(users, inviter))
	if err != nil {
		s.log.ErrorContext(ctx, "invite to game", "err", err)
		return []uuid.UUID{}
	}
	data := gameData(g)
	data["inviterId"] = inviter
	if u, err := s.store.UserByID(ctx, inviter); err == nil {
		data["inviterName"] = u.DisplayName
	}
	s.notify(ctx, domain.NotifyGameInvite, data, ids...)
	return ids
}

func (s *Server) myGames(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	if err := q.Err(); err != nil {
		return err
	}
	rows, err := s.store.UserGames(r.Context(), principal(r).UserID, q.Str("past") == "true", limit, offset)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

func (s *Server) myBookings(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	if err := q.Err(); err != nil {
		return err
	}
	rows, err := s.store.UserBookings(r.Context(), principal(r).UserID, q.Str("past") == "true", limit, offset)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}
