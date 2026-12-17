package api

import (
	"net/http"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
	"github.com/usmhic/moulballon/api/internal/store"
)

func (s *Server) searchPlayers(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	f := store.PlayerFilter{
		Q:          q.Str("q"),
		CityID:     q.Str("cityId"),
		Position:   q.OneOf("position", domain.Positions...),
		SkillLevel: q.OneOf("skillLevel", domain.SkillLevels...),
		Limit:      limit,
		Offset:     offset,
	}
	if err := q.Err(); err != nil {
		return err
	}
	rows, err := s.store.SearchPlayers(r.Context(), f)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

func (s *Server) getPlayer(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	p, err := s.store.PlayerProfile(r.Context(), id, viewer(r))
	if err != nil {
		return storeErr(err, "player")
	}
	httpx.JSON(w, 200, p)
	return nil
}

func (s *Server) endorse(w http.ResponseWriter, r *http.Request) error {
	me := principal(r)
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	skill := r.PathValue("skill")
	if !domain.In(skill, domain.EndorsementSkill) {
		return httpx.NotFound("skill")
	}
	if id == me.UserID {
		return httpx.Unprocessable("self_endorsement", "you cannot endorse yourself")
	}
	created, err := s.store.Endorse(r.Context(), me.UserID, id, skill)
	if err != nil {
		return storeErr(err, "player")
	}
	if created {
		s.notify(r.Context(), domain.NotifyEndorsement, map[string]any{
			"skill": skill, "userId": me.UserID, "userName": s.displayName(r, me.UserID),
		}, id)
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) unendorse(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	if err := s.store.Unendorse(r.Context(), principal(r).UserID, id, r.PathValue("skill")); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) listConnections(w http.ResponseWriter, r *http.Request) error {
	list, err := s.store.ListConnections(r.Context(), principal(r).UserID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

type connectionReq struct {
	UserID uuid.UUID `json:"userId"`
}

func (s *Server) requestConnection(w http.ResponseWriter, r *http.Request) error {
	var in connectionReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	me := principal(r)
	if in.UserID == me.UserID || in.UserID == uuid.Nil {
		return httpx.Validation(map[string]string{"userId": domain.MsgInvalid})
	}
	st, outcome, err := s.store.RequestConnection(r.Context(), me.UserID, in.UserID)
	if err != nil {
		return storeErr(err, "player")
	}
	data := map[string]any{"connectionId": st.ID, "userId": me.UserID, "userName": s.displayName(r, me.UserID)}
	status := 200
	switch outcome {
	case store.ConnectionRequested:
		s.notify(r.Context(), domain.NotifyConnectionRequest, data, in.UserID)
		status = 201
	case store.ConnectionAccepted:
		s.notify(r.Context(), domain.NotifyConnectionAccepted, data, in.UserID)
	}
	httpx.JSON(w, status, st)
	return nil
}

func (s *Server) acceptConnection(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	me := principal(r)
	requester, err := s.store.AcceptConnection(r.Context(), id, me.UserID)
	if err != nil {
		return storeErr(err, "connection request")
	}
	s.notify(r.Context(), domain.NotifyConnectionAccepted, map[string]any{
		"connectionId": id, "userId": me.UserID, "userName": s.displayName(r, me.UserID),
	}, requester)
	httpx.NoContent(w)
	return nil
}

func (s *Server) deleteConnection(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	if err := s.store.DeleteConnection(r.Context(), id, principal(r).UserID); err != nil {
		return storeErr(err, "connection")
	}
	httpx.NoContent(w)
	return nil
}

// displayName returns a user's name for notification payloads ("" if unknown).
func (s *Server) displayName(r *http.Request, id uuid.UUID) string {
	u, err := s.store.UserByID(r.Context(), id)
	if err != nil {
		return ""
	}
	return u.DisplayName
}
