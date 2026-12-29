package api

import (
	"net/http"
	"slices"
	"strings"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
	"github.com/usmhic/moulballon/api/internal/mail"
	"github.com/usmhic/moulballon/api/internal/store"
)

// overrides reports whether the caller acts as an admin on something that is not theirs.
func overrides(r *http.Request, owners ...uuid.UUID) bool {
	me := principal(r)
	return isAdmin(me) && !slices.Contains(owners, me.UserID)
}

// adminDo makes a change and writes it in the log, together or not at all.
func (s *Server) adminDo(r *http.Request, action, targetID, targetName, detail string, change func(*store.Store) error) error {
	return s.store.InTx(r.Context(), func(tx *store.Store) error {
		if err := change(tx); err != nil {
			return err
		}
		return tx.RecordAction(r.Context(), principal(r).UserID, action, targetID, targetName, detail)
	})
}

func (s *Server) adminStats(w http.ResponseWriter, r *http.Request) error {
	st, err := s.store.Stats(r.Context())
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, st)
	return nil
}

func (s *Server) adminOverview(w http.ResponseWriter, r *http.Request) error {
	o, err := s.store.AdminOverview(r.Context())
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, o)
	return nil
}

func (s *Server) adminActivity(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	if err := q.Err(); err != nil {
		return err
	}
	rows, err := s.store.AdminActions(r.Context(), limit, offset)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

// adminList answers a searchable list. `status` holds the values its status filter allows.
func adminList[T any](w http.ResponseWriter, r *http.Request, status []string, load func(store.AdminFilter) ([]T, error)) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	f := store.AdminFilter{
		Q: q.Str("q"), Status: q.OneOf("status", status...), Role: q.OneOf("role", domain.Roles...),
		RefundDue: q.OneOf("refundDue", "true", "false") == "true", Limit: limit, Offset: offset,
	}
	if v := q.OneOf("suspended", "true", "false"); v != "" {
		suspended := v == "true"
		f.Suspended = &suspended
	}
	if err := q.Err(); err != nil {
		return err
	}
	rows, err := load(f)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

func (s *Server) adminUsers(w http.ResponseWriter, r *http.Request) error {
	return adminList(w, r, nil, func(f store.AdminFilter) ([]domain.AdminUser, error) { return s.store.AdminUsers(r.Context(), f) })
}

type adminUserReq struct {
	Role      *string `json:"role"`
	Suspended *bool   `json:"suspended"`
	Reason    string  `json:"reason"`
}

// adminUpdateUser suspends or restores an account, or changes its role. It counts at once: every
// request reads the account.
func (s *Server) adminUpdateUser(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	var in adminUserReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	in.Reason = strings.TrimSpace(in.Reason)
	p := domain.Problems{}
	p.Check(in.Role == nil || domain.In(*in.Role, domain.Roles), "role", domain.MsgInvalid)
	p.Check(domain.LenBetween(in.Reason, 0, 200), "reason", domain.MsgTooLong)
	if err := httpx.Validation(p); err != nil {
		return err
	}
	if id == principal(r).UserID {
		return httpx.Conflict("own_account", "another admin has to change your account")
	}
	u, err := s.store.AdminUser(r.Context(), id)
	if err != nil {
		return storeErr(err, "user")
	}
	if in.Role != nil && *in.Role != u.Role {
		if *in.Role == domain.RolePlayer && u.Venues > 0 {
			return httpx.Conflict("owns_venues", "this account still runs venues")
		}
		if err := s.adminDo(r, domain.ActionUserRole, id.String(), u.Email, *in.Role, func(tx *store.Store) error {
			return tx.SetRole(r.Context(), id, *in.Role)
		}); err != nil {
			return err
		}
	}
	if in.Suspended != nil && *in.Suspended != (u.SuspendedAt != nil) {
		action, change := domain.ActionUserRestored, func(tx *store.Store) error { return tx.RestoreUser(r.Context(), id) }
		if *in.Suspended {
			action, change = domain.ActionUserSuspended, func(tx *store.Store) error { return tx.SuspendUser(r.Context(), id, in.Reason) }
		}
		if err := s.adminDo(r, action, id.String(), u.Email, in.Reason, change); err != nil {
			return err
		}
		if *in.Suspended {
			s.mailSuspension(r, id, in.Reason)
		}
	}
	if u, err = s.store.AdminUser(r.Context(), id); err != nil {
		return storeErr(err, "user")
	}
	httpx.JSON(w, 200, u)
	return nil
}

// mailSuspension tells someone why they cannot sign in anymore. A mail that fails is only logged.
func (s *Server) mailSuspension(r *http.Request, id uuid.UUID, reason string) {
	u, err := s.store.UserByID(r.Context(), id)
	if err == nil {
		subject, body := suspensionEmail(u.Locale, u.DisplayName, reason)
		err = s.mail.Send(r.Context(), mail.Message{To: u.Email, Subject: subject, Text: body})
	}
	if err != nil {
		s.log.ErrorContext(r.Context(), "send suspension email", "err", err)
	}
}

func suspensionEmail(locale, name, reason string) (subject, body string) {
	var hello, text, why, end string
	switch locale {
	case "ar":
		subject, hello, why = "تم تعليق حسابك على Moul Ballon", "مرحبا "+name+"،", "السبب: "
		text = "علّق فريق Moul Ballon حسابك. لا يمكنك تسجيل الدخول، وما نشرته لم يعد ظاهرا."
		end = "إذا كنت ترى أن في الأمر خطأ، فاكتب إلى الفريق."
	case "es":
		subject, hello, why = "Tu cuenta de Moul Ballon está suspendida", "Hola "+name+",", "Motivo: "
		text = "El equipo de Moul Ballon ha suspendido tu cuenta. No puedes iniciar sesión y lo que has publicado ya no se ve."
		end = "Si crees que es un error, escribe al equipo."
	case "en":
		subject, hello, why = "Your Moul Ballon account is suspended", "Hi "+name+",", "Reason: "
		text = "The Moul Ballon team has suspended your account. You cannot sign in, and what you published is hidden."
		end = "If you think this is a mistake, write to the team."
	default:
		subject, hello, why = "Votre compte Moul Ballon est suspendu", "Bonjour "+name+",", "Raison : "
		text = "L'équipe Moul Ballon a suspendu votre compte. Vous ne pouvez plus vous connecter, et ce que vous avez publié est masqué."
		end = "Si vous pensez que c'est une erreur, écrivez à l'équipe."
	}
	if reason != "" {
		text += "\n\n" + why + reason
	}
	return subject, hello + "\n\n" + text + "\n\n" + end
}

// ---------------------------------------------------------------------------
// Venues, bookings, games and groups
// ---------------------------------------------------------------------------

func (s *Server) adminVenues(w http.ResponseWriter, r *http.Request) error {
	return adminList(w, r, domain.VenueStatuses, func(f store.AdminFilter) ([]domain.AdminVenue, error) { return s.store.AdminVenues(r.Context(), f) })
}

type venueStatusReq struct {
	Status string `json:"status"`
}

func (s *Server) adminSetVenueStatus(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	var in venueStatusReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if !domain.In(in.Status, domain.VenueStatuses) {
		return httpx.Validation(map[string]string{"status": domain.MsgInvalid})
	}
	v, err := s.store.VenueByID(r.Context(), id)
	if err != nil {
		return storeErr(err, "venue")
	}
	if in.Status == "published" {
		if err := s.checkPublishable(r.Context(), id); err != nil {
			return err
		}
	}
	if err := s.adminDo(r, domain.ActionVenueStatus, id.String(), v.Name, in.Status, func(tx *store.Store) error {
		patch := &store.Patch{}
		patch.Set("status", in.Status)
		v, err = tx.UpdateVenue(r.Context(), id, patch)
		return err
	}); err != nil {
		return storeErr(err, "venue")
	}
	httpx.JSON(w, 200, v)
	return nil
}

func (s *Server) adminBookings(w http.ResponseWriter, r *http.Request) error {
	return adminList(w, r, bookingStatuses, func(f store.AdminFilter) ([]domain.AdminBooking, error) { return s.store.AdminBookings(r.Context(), f) })
}

// adminMarkRefunded records a refund made at the bank. It moves no money: see docs/payments.md.
func (s *Server) adminMarkRefunded(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	b, err := s.store.BookingByID(r.Context(), id)
	if err != nil {
		return storeErr(err, "booking")
	}
	if err := s.adminDo(r, domain.ActionBookingRefunded, id.String(), bookingLabel(b), "", func(tx *store.Store) error {
		return tx.MarkRefunded(r.Context(), id)
	}); err != nil {
		return storeErr(err, "refund")
	}
	httpx.NoContent(w)
	return nil
}

// bookingLabel names a booking in the log.
func bookingLabel(b domain.Booking) string { return b.BookerName + ", " + b.VenueName }

func (s *Server) adminGames(w http.ResponseWriter, r *http.Request) error {
	return adminList(w, r, domain.GameStatuses, func(f store.AdminFilter) ([]domain.Game, error) { return s.store.AdminGames(r.Context(), f) })
}

func (s *Server) adminGroups(w http.ResponseWriter, r *http.Request) error {
	return adminList(w, r, nil, func(f store.AdminFilter) ([]domain.AdminGroup, error) { return s.store.AdminGroups(r.Context(), f) })
}

func (s *Server) adminDeleteGroup(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	g, err := s.store.GroupByID(r.Context(), id, viewer(r))
	if err != nil {
		return storeErr(err, "group")
	}
	if err := s.adminDo(r, domain.ActionGroupDeleted, id.String(), g.Name, "", func(tx *store.Store) error {
		return tx.DeleteGroup(r.Context(), id)
	}); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

// ---------------------------------------------------------------------------
// Cities
// ---------------------------------------------------------------------------

func (s *Server) adminCities(w http.ResponseWriter, r *http.Request) error {
	list, err := s.store.AdminCities(r.Context())
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

type citySetReq struct {
	Active bool `json:"active"`
}

func (s *Server) adminSetCity(w http.ResponseWriter, r *http.Request) error {
	var in citySetReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	c, err := s.store.CityByID(r.Context(), r.PathValue("id"))
	if err != nil {
		return storeErr(err, "city")
	}
	action := domain.ActionCityClosed
	if in.Active {
		action = domain.ActionCityOpened
	}
	if err := s.adminDo(r, action, c.ID, c.NameFr, "", func(tx *store.Store) error {
		c, err = tx.SetCityActive(r.Context(), c.ID, in.Active)
		return err
	}); err != nil {
		return storeErr(err, "city")
	}
	httpx.JSON(w, 200, c)
	return nil
}
