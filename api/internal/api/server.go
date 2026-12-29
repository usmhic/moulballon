// Package api exposes Moul Ballon's REST API (v1). Every route is declared in
// Routes(), which is also checked against openapi/openapi.yaml by the tests.
package api

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/auth"
	"github.com/usmhic/moulballon/api/internal/config"
	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
	"github.com/usmhic/moulballon/api/internal/mail"
	"github.com/usmhic/moulballon/api/internal/payments"
	"github.com/usmhic/moulballon/api/internal/storage"
	"github.com/usmhic/moulballon/api/internal/store"
	"github.com/usmhic/moulballon/api/openapi"
)

// Access is the minimum privilege a route requires.
type Access int

// Access levels.
const (
	Public   Access = iota // anyone
	Optional               // anyone; the caller is identified when a token is sent
	User                   // any signed-in user
	Owner                  // venue owners (and admins)
	Admin                  // platform admins
)

// Route is one API endpoint.
type Route struct {
	Method  string
	Path    string
	Access  Access
	Handler httpx.HandlerFunc
}

// Deps are the server's collaborators.
type Deps struct {
	Config   config.Config
	Log      *slog.Logger
	Store    *store.Store
	Storage  storage.Store
	Mail     mail.Sender
	Payments payments.Provider // nil when online payment is disabled
}

// Server implements the HTTP API.
type Server struct {
	cfg      config.Config
	log      *slog.Logger
	store    *store.Store
	storage  storage.Store
	mail     mail.Sender
	payments payments.Provider
	tokens   *auth.Tokens
	signer   *payments.Signer
	limiter  *httpx.RateLimiter
	now      func() time.Time
	bg       func(func(context.Context))
}

// New creates a Server.
func New(d Deps) *Server {
	s := &Server{
		cfg:      d.Config,
		log:      d.Log,
		store:    d.Store,
		storage:  d.Storage,
		mail:     d.Mail,
		payments: d.Payments,
		tokens:   auth.NewTokens(d.Config.JWTSecret, d.Config.AccessTokenTTL),
		signer:   payments.NewSigner(d.Config.JWTSecret),
		limiter:  httpx.NewRateLimiter(6*time.Second, 10), // auth endpoints: burst 10, then 10/min
		now:      time.Now,
	}
	s.bg = func(fn func(context.Context)) {
		go func() {
			ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
			defer cancel()
			fn(ctx)
		}()
	}
	return s
}

// Routes lists every endpoint of the API.
func (s *Server) Routes() []Route {
	return []Route{
		// Auth
		{"POST", "/v1/auth/register", Public, s.register},
		{"POST", "/v1/auth/login", Public, s.login},
		{"POST", "/v1/auth/refresh", Public, s.refresh},
		{"POST", "/v1/auth/logout", Public, s.logout},
		{"POST", "/v1/auth/password/forgot", Public, s.forgotPassword},
		{"POST", "/v1/auth/password/reset", Public, s.resetPassword},

		// Current user
		{"GET", "/v1/me", User, s.getMe},
		{"PATCH", "/v1/me", User, s.updateMe},
		{"DELETE", "/v1/me", User, s.deleteMe},
		{"POST", "/v1/me/password", User, s.changePassword},
		{"POST", "/v1/me/avatar", User, s.uploadAvatar},
		{"GET", "/v1/me/games", User, s.myGames},
		{"GET", "/v1/me/bookings", User, s.myBookings},
		{"GET", "/v1/me/groups", User, s.myGroups},
		{"GET", "/v1/me/invitations", User, s.myInvitations},
		{"POST", "/v1/me/devices", User, s.registerDevice},
		{"DELETE", "/v1/me/devices", User, s.unregisterDevice},

		// Reference data
		{"GET", "/v1/meta", Public, s.meta},
		{"GET", "/v1/cities", Public, s.listCities},

		// Players & social graph
		{"GET", "/v1/players", Optional, s.searchPlayers},
		{"GET", "/v1/players/{id}", Optional, s.getPlayer},
		{"PUT", "/v1/players/{id}/endorsements/{skill}", User, s.endorse},
		{"DELETE", "/v1/players/{id}/endorsements/{skill}", User, s.unendorse},
		{"GET", "/v1/connections", User, s.listConnections},
		{"POST", "/v1/connections", User, s.requestConnection},
		{"POST", "/v1/connections/{id}/accept", User, s.acceptConnection},
		{"DELETE", "/v1/connections/{id}", User, s.deleteConnection},

		// Venues & pitches
		{"GET", "/v1/venues", Public, s.searchVenues},
		{"POST", "/v1/venues", Owner, s.createVenue},
		{"GET", "/v1/venues/{id}", Optional, s.getVenue},
		{"PATCH", "/v1/venues/{id}", Owner, s.updateVenue},
		{"PUT", "/v1/venues/{id}/hours", Owner, s.setHours},
		{"POST", "/v1/venues/{id}/photos", Owner, s.uploadPhoto},
		{"DELETE", "/v1/venues/{id}/photos/{photoId}", Owner, s.deletePhoto},
		{"POST", "/v1/venues/{id}/pitches", Owner, s.createPitch},
		{"PATCH", "/v1/pitches/{id}", Owner, s.updatePitch},
		{"DELETE", "/v1/pitches/{id}", Owner, s.deletePitch},
		{"GET", "/v1/pitches/{id}/availability", Optional, s.availability},
		{"GET", "/v1/pitches/{id}/closures", Owner, s.listClosures},
		{"POST", "/v1/pitches/{id}/closures", Owner, s.createClosure},
		{"DELETE", "/v1/pitches/{id}/closures/{closureId}", Owner, s.deleteClosure},

		// Bookings & payments
		{"POST", "/v1/bookings", User, s.createBooking},
		{"GET", "/v1/bookings/{id}", User, s.getBooking},
		{"POST", "/v1/bookings/{id}/cancel", User, s.cancelBooking},
		{"POST", "/v1/bookings/{id}/checkout", User, s.checkoutBooking},
		{"GET", "/v1/payments/checkout/{id}", Public, s.checkoutPage},
		{"GET", "/v1/payments/return/{id}", Public, s.paymentReturn},
		{"POST", "/v1/payments/return/{id}", Public, s.paymentReturn},
		{"POST", "/v1/payments/cmi/callback", Public, s.cmiCallback},
		{"POST", "/v1/payments/sandbox/complete", Public, s.sandboxComplete},

		// Owner dashboard
		{"GET", "/v1/owner/summary", Owner, s.ownerSummary},
		{"GET", "/v1/owner/venues", Owner, s.ownerVenues},
		{"GET", "/v1/owner/bookings", Owner, s.ownerBookings},
		{"POST", "/v1/owner/bookings/{id}/status", Owner, s.ownerSetBookingStatus},

		// Games
		{"GET", "/v1/games", Optional, s.searchGames},
		{"POST", "/v1/games", User, s.createGame},
		{"GET", "/v1/games/{id}", Optional, s.getGame},
		{"PATCH", "/v1/games/{id}", User, s.updateGame},
		{"POST", "/v1/games/{id}/cancel", User, s.cancelGame},
		{"POST", "/v1/games/{id}/join", User, s.joinGame},
		{"POST", "/v1/games/{id}/leave", User, s.leaveGame},
		{"POST", "/v1/games/{id}/invitations", User, s.inviteToGame},

		// Groups
		{"POST", "/v1/groups", User, s.createGroup},
		{"GET", "/v1/groups/{id}", User, s.getGroup},
		{"PATCH", "/v1/groups/{id}", User, s.updateGroup},
		{"DELETE", "/v1/groups/{id}", User, s.deleteGroup},
		{"POST", "/v1/groups/{id}/invite-code", User, s.rotateInviteCode},
		{"GET", "/v1/groups/{id}/members", User, s.groupMembers},
		{"PATCH", "/v1/groups/{id}/members/{userId}", User, s.setMemberRole},
		{"DELETE", "/v1/groups/{id}/members/{userId}", User, s.removeMember},
		{"GET", "/v1/groups/{id}/invitations", User, s.groupInvitations},
		{"POST", "/v1/groups/{id}/invitations", User, s.inviteToGroup},
		{"GET", "/v1/groups/{id}/games", User, s.groupGames},
		{"GET", "/v1/groups/{id}/schedules", User, s.groupSchedules},
		{"POST", "/v1/groups/{id}/schedules", User, s.createSchedule},
		{"DELETE", "/v1/groups/{id}/schedules/{scheduleId}", User, s.deleteSchedule},
		{"GET", "/v1/invites/{code}", User, s.previewInvite},
		{"POST", "/v1/invites/{code}/join", User, s.joinByInvite},
		{"POST", "/v1/invitations/{id}/accept", User, s.acceptInvitation},
		{"POST", "/v1/invitations/{id}/decline", User, s.declineInvitation},

		// Notifications
		{"GET", "/v1/notifications", User, s.listNotifications},
		{"GET", "/v1/notifications/unread-count", User, s.unreadCount},
		{"POST", "/v1/notifications/read", User, s.markRead},

		// Administration
		{"GET", "/v1/admin/stats", Admin, s.adminStats},
		{"GET", "/v1/admin/venues", Admin, s.adminVenues},
		{"PATCH", "/v1/admin/venues/{id}", Admin, s.adminSetVenueStatus},
		{"PATCH", "/v1/admin/cities/{id}", Admin, s.adminSetCity},
		{"GET", "/v1/admin/overview", Admin, s.adminOverview},
		{"GET", "/v1/admin/users", Admin, s.adminUsers},
		{"PATCH", "/v1/admin/users/{id}", Admin, s.adminUpdateUser},
		{"GET", "/v1/admin/bookings", Admin, s.adminBookings},
		{"POST", "/v1/admin/bookings/{id}/refunded", Admin, s.adminMarkRefunded},
		{"GET", "/v1/admin/games", Admin, s.adminGames},
		{"GET", "/v1/admin/groups", Admin, s.adminGroups},
		{"DELETE", "/v1/admin/groups/{id}", Admin, s.adminDeleteGroup},
		{"GET", "/v1/admin/cities", Admin, s.adminCities},
		{"GET", "/v1/admin/activity", Admin, s.adminActivity},
	}
}

// Handler returns the fully wired HTTP handler.
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	for _, rt := range s.Routes() {
		h := httpx.Wrap(s.log, s.guard(rt.Access, rt.Handler))
		if s.limiter != nil && strings.HasPrefix(rt.Path, "/v1/auth/") {
			h = s.limiter.Limit(s.cfg.TrustProxy)(h)
		}
		mux.Handle(rt.Method+" "+rt.Path, h)
	}
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, 200, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if err := s.store.Ping(ctx); err != nil {
			httpx.JSON(w, 503, map[string]string{"status": "database unavailable"})
			return
		}
		httpx.JSON(w, 200, map[string]string{"status": "ready"})
	})
	mux.HandleFunc("GET /openapi.yaml", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/yaml")
		_, _ = w.Write(openapi.Spec)
	})
	if l, ok := s.storage.(*storage.Local); ok {
		mux.Handle("GET /media/", l.Handler())
	}
	mux.Handle("/", httpx.Wrap(s.log, func(http.ResponseWriter, *http.Request) error { return httpx.NotFound("route") }))

	return httpx.Chain(mux,
		httpx.WithRequestID,
		httpx.Logger(s.log),
		httpx.Recover(s.log),
		httpx.SecurityHeaders,
		httpx.CORS(s.cfg.CORSOrigins),
	)
}

// guard authenticates the caller and enforces the route's access level.
func (s *Server) guard(level Access, next httpx.HandlerFunc) httpx.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) error {
		if level == Public {
			return next(w, r)
		}
		if h := r.Header.Get("Authorization"); h != "" {
			token, ok := strings.CutPrefix(h, "Bearer ")
			if !ok {
				return httpx.Unauthorized()
			}
			invalid := &httpx.Error{Status: 401, Code: "invalid_token", Message: "access token is invalid or expired"}
			p, err := s.tokens.Parse(strings.TrimSpace(token))
			if err != nil {
				return invalid
			}
			// The account, not the token, says what the caller may do: a suspension or a new role counts at once.
			state, err := s.store.AccountState(r.Context(), p.UserID)
			if errors.Is(err, store.ErrNotFound) {
				return invalid
			}
			if err != nil {
				return err
			}
			if state.Suspended {
				return errSuspended(401)
			}
			p.Role = state.Role
			r = r.WithContext(auth.WithPrincipal(r.Context(), p))
		}
		p, authed := auth.FromContext(r.Context())
		switch {
		case level == Optional:
		case !authed:
			return httpx.Unauthorized()
		case level == Owner && p.Role != domain.RoleOwner && p.Role != domain.RoleAdmin:
			return httpx.Forbidden()
		case level == Admin && p.Role != domain.RoleAdmin:
			return httpx.Forbidden()
		}
		return next(w, r)
	}
}

// errSuspended refuses a suspended account: with 401 a client drops its session.
func errSuspended(status int) error {
	return &httpx.Error{Status: status, Code: "account_suspended", Message: "this account is suspended"}
}

// principal returns the authenticated caller (only call on User+ routes).
func principal(r *http.Request) auth.Principal {
	p, _ := auth.FromContext(r.Context())
	return p
}

// viewer returns the caller's id when authenticated.
func viewer(r *http.Request) *uuid.UUID {
	if p, ok := auth.FromContext(r.Context()); ok {
		return &p.UserID
	}
	return nil
}

func isAdmin(p auth.Principal) bool { return p.Role == domain.RoleAdmin }

// storeErr maps store sentinel errors onto API errors.
func storeErr(err error, what string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, store.ErrNotFound):
		return httpx.NotFound(what)
	case errors.Is(err, store.ErrSlotTaken):
		return httpx.Conflict("slot_taken", "this time slot is no longer available")
	case errors.Is(err, store.ErrGameClosed):
		return httpx.Conflict("game_closed", "this game is not open anymore")
	case errors.Is(err, store.ErrAlreadyJoined):
		return httpx.Conflict("already_joined", "you are already in this game")
	case errors.Is(err, store.ErrNotInvited):
		return &httpx.Error{Status: 403, Code: "invitation_required", Message: "this game is invite-only"}
	case errors.Is(err, store.ErrNotMember):
		return &httpx.Error{Status: 403, Code: "members_only", Message: "only group members can do this"}
	case errors.Is(err, store.ErrAlreadyMember):
		return httpx.Conflict("already_member", "already a member of this group")
	case errors.Is(err, store.ErrAlreadyInvited):
		return httpx.Conflict("already_invited", "an invitation is already pending")
	case errors.Is(err, store.ErrOrganizerLeave):
		return httpx.Conflict("organizer_cannot_leave", "cancel the game instead of leaving it")
	case errors.Is(err, store.ErrHasBookings):
		return httpx.Conflict("has_upcoming_bookings", "cancel upcoming bookings first")
	case errors.Is(err, store.ErrOwnsVenues):
		return httpx.Conflict("owns_venues", "transfer or close your venues before deleting your account")
	}
	return err
}

// notify stores notifications; failures are logged, never surfaced to the caller.
func (s *Server) notify(ctx context.Context, kind string, data map[string]any, users ...uuid.UUID) {
	if err := s.store.Notify(ctx, kind, data, users...); err != nil {
		s.log.ErrorContext(ctx, "notify failed", "kind", kind, "err", err)
	}
}

func without(ids []uuid.UUID, skip uuid.UUID) []uuid.UUID {
	out := ids[:0:0]
	for _, id := range ids {
		if id != skip {
			out = append(out, id)
		}
	}
	return out
}

// location loads a timezone, defaulting to Africa/Casablanca.
func location(tz string) *time.Location {
	if loc, err := time.LoadLocation(tz); err == nil {
		return loc
	}
	loc, _ := time.LoadLocation(domain.DefaultTimezone)
	return loc
}
