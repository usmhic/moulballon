package api

import (
	"net/http"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/auth"
	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
)

func (s *Server) listNotifications(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	if err := q.Err(); err != nil {
		return err
	}
	rows, err := s.store.ListNotifications(r.Context(), principal(r).UserID, q.Str("unread") == "true", limit, offset)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

func (s *Server) unreadCount(w http.ResponseWriter, r *http.Request) error {
	n, err := s.store.UnreadCount(r.Context(), principal(r).UserID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, map[string]int{"count": n})
	return nil
}

type markReadReq struct {
	IDs []uuid.UUID `json:"ids"`
}

func (s *Server) markRead(w http.ResponseWriter, r *http.Request) error {
	var in markReadReq
	if err := decodeOptional(r, &in); err != nil {
		return err
	}
	if len(in.IDs) > 200 {
		return httpx.Validation(map[string]string{"ids": domain.MsgRange})
	}
	if in.IDs == nil {
		in.IDs = []uuid.UUID{}
	}
	if err := s.store.MarkNotificationsRead(r.Context(), principal(r).UserID, in.IDs); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

// ---------------------------------------------------------------------------
// Helpers shared by handlers
// ---------------------------------------------------------------------------

// principalOK returns the caller when authenticated (for Optional routes).
func principalOK(r *http.Request) (auth.Principal, bool) {
	return auth.FromContext(r.Context())
}

// decodeOptional decodes a JSON body when one was sent.
func decodeOptional(r *http.Request, dst any) error {
	if r.ContentLength == 0 {
		return nil
	}
	return httpx.Decode(r, dst)
}
