package api

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/auth"
	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/httpx"
	"github.com/usmhic/moulballon/api/internal/mail"
	"github.com/usmhic/moulballon/api/internal/storage"
	"github.com/usmhic/moulballon/api/internal/store"
)

type session struct {
	AccessToken  string      `json:"accessToken"`
	RefreshToken string      `json:"refreshToken"`
	ExpiresAt    time.Time   `json:"expiresAt"`
	User         domain.User `json:"user"`
}

func (s *Server) newSession(ctx context.Context, r *http.Request, u domain.User) (session, error) {
	access, exp, err := s.tokens.Issue(u.ID, u.Role)
	if err != nil {
		return session{}, err
	}
	refresh, hash, err := auth.NewOpaqueToken()
	if err != nil {
		return session{}, err
	}
	if err := s.store.CreateRefreshToken(ctx, u.ID, uuid.New(), hash, s.now().Add(s.cfg.RefreshTokenTTL), r.UserAgent()); err != nil {
		return session{}, err
	}
	return session{AccessToken: access, RefreshToken: refresh, ExpiresAt: exp, User: u}, nil
}

type registerReq struct {
	Email       string  `json:"email"`
	Password    string  `json:"password"`
	DisplayName string  `json:"displayName"`
	Role        string  `json:"role"`
	CityID      *string `json:"cityId"`
	Locale      string  `json:"locale"`
}

func (s *Server) register(w http.ResponseWriter, r *http.Request) error {
	var in registerReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	in.DisplayName = strings.TrimSpace(in.DisplayName)
	if in.Role == "" {
		in.Role = domain.RolePlayer
	}
	if in.Locale == "" {
		in.Locale = "fr"
	}
	p := domain.Problems{}
	p.Check(domain.ValidEmail(in.Email), "email", domain.MsgInvalid)
	p.Check(domain.ValidPassword(in.Password), "password", domain.MsgTooShort)
	p.Check(domain.LenBetween(in.DisplayName, 2, 60), "displayName", domain.MsgInvalid)
	p.Check(in.Role == domain.RolePlayer || in.Role == domain.RoleOwner, "role", domain.MsgInvalid)
	p.Check(domain.In(in.Locale, domain.Locales), "locale", domain.MsgInvalid)
	if in.CityID != nil {
		if _, err := s.store.CityByID(r.Context(), *in.CityID); err != nil {
			p.Check(false, "cityId", domain.MsgInvalid)
		}
	}
	if err := httpx.Validation(p); err != nil {
		return err
	}
	hash, err := auth.HashPassword(in.Password)
	if err != nil {
		return err
	}
	u, err := s.store.CreateUser(r.Context(), store.NewUser{
		Email: in.Email, PasswordHash: hash, DisplayName: in.DisplayName, Role: in.Role, CityID: in.CityID, Locale: in.Locale,
	})
	if errors.Is(err, store.ErrEmailTaken) {
		return httpx.Conflict("email_taken", "an account already exists for this e-mail")
	}
	if err != nil {
		return err
	}
	sess, err := s.newSession(r.Context(), r, u)
	if err != nil {
		return err
	}
	httpx.JSON(w, http.StatusCreated, sess)
	return nil
}

type loginReq struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (s *Server) login(w http.ResponseWriter, r *http.Request) error {
	var in loginReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	invalid := &httpx.Error{Status: 401, Code: "invalid_credentials", Message: "e-mail or password is incorrect"}
	u, err := s.store.UserByEmail(r.Context(), strings.TrimSpace(in.Email))
	if errors.Is(err, store.ErrNotFound) {
		auth.EqualiseTiming(in.Password)
		return invalid
	}
	if err != nil {
		return err
	}
	ok, err := auth.VerifyPassword(in.Password, u.PasswordHash)
	if err != nil || !ok {
		return invalid
	}
	if u.Suspended {
		return errSuspended(403)
	}
	sess, err := s.newSession(r.Context(), r, u)
	if err != nil {
		return err
	}
	httpx.JSON(w, http.StatusOK, sess)
	return nil
}

type refreshReq struct {
	RefreshToken string `json:"refreshToken"`
}

func (s *Server) refresh(w http.ResponseWriter, r *http.Request) error {
	var in refreshReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	plain, hash, err := auth.NewOpaqueToken()
	if err != nil {
		return err
	}
	u, err := s.store.RotateRefreshToken(r.Context(), auth.HashToken(in.RefreshToken), hash, s.now().Add(s.cfg.RefreshTokenTTL), r.UserAgent())
	if errors.Is(err, store.ErrInvalidToken) || errors.Is(err, store.ErrTokenReuse) {
		if errors.Is(err, store.ErrTokenReuse) {
			s.log.WarnContext(r.Context(), "refresh token reuse detected; session revoked", "user", u.ID)
		}
		return &httpx.Error{Status: 401, Code: "invalid_refresh_token", Message: "please sign in again"}
	}
	if err != nil {
		return err
	}
	access, exp, err := s.tokens.Issue(u.ID, u.Role)
	if err != nil {
		return err
	}
	httpx.JSON(w, http.StatusOK, session{AccessToken: access, RefreshToken: plain, ExpiresAt: exp, User: u})
	return nil
}

func (s *Server) logout(w http.ResponseWriter, r *http.Request) error {
	var in refreshReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if err := s.store.RevokeRefreshFamily(r.Context(), auth.HashToken(in.RefreshToken)); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

type forgotReq struct {
	Email string `json:"email"`
}

func (s *Server) forgotPassword(w http.ResponseWriter, r *http.Request) error {
	var in forgotReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	// Always answer 204 so the endpoint cannot be used to discover accounts.
	email := strings.TrimSpace(in.Email)
	s.bg(func(ctx context.Context) {
		u, err := s.store.UserByEmail(ctx, email)
		if err != nil {
			return
		}
		plain, hash, err := auth.NewOpaqueToken()
		if err != nil {
			return
		}
		if err := s.store.CreatePasswordReset(ctx, u.ID, hash, time.Now().Add(time.Hour)); err != nil {
			s.log.ErrorContext(ctx, "create password reset", "err", err)
			return
		}
		link := s.cfg.WebURL + "/reset-password?token=" + plain
		subject, body := resetEmail(u.Locale, u.DisplayName, link)
		if err := s.mail.Send(ctx, mail.Message{To: u.Email, Subject: subject, Text: body}); err != nil {
			s.log.ErrorContext(ctx, "send reset email", "err", err)
		}
	})
	httpx.NoContent(w)
	return nil
}

func resetEmail(locale, name, link string) (string, string) {
	switch locale {
	case "ar":
		return "إعادة تعيين كلمة المرور - Moul Ballon",
			"مرحبا " + name + "،\n\nلإعادة تعيين كلمة المرور، افتح الرابط التالي (صالح لمدة ساعة):\n" + link + "\n\nإذا لم تطلب ذلك، تجاهل هذه الرسالة."
	case "es":
		return "Restablece tu contraseña de Moul Ballon",
			"Hola " + name + ",\n\nAbre este enlace para elegir una nueva contraseña (válido durante una hora):\n" + link + "\n\nSi no lo has pedido tú, puedes ignorar este correo."
	case "en":
		return "Reset your Moul Ballon password",
			"Hi " + name + ",\n\nOpen this link to choose a new password (valid for one hour):\n" + link + "\n\nIf you did not ask for this, you can ignore this e-mail."
	default:
		return "Réinitialisez votre mot de passe Moul Ballon",
			"Bonjour " + name + ",\n\nOuvrez ce lien pour choisir un nouveau mot de passe (valable une heure) :\n" + link + "\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail."
	}
}

type resetReq struct {
	Token    string `json:"token"`
	Password string `json:"password"`
}

func (s *Server) resetPassword(w http.ResponseWriter, r *http.Request) error {
	var in resetReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if !domain.ValidPassword(in.Password) {
		return httpx.Validation(map[string]string{"password": domain.MsgTooShort})
	}
	hash, err := auth.HashPassword(in.Password)
	if err != nil {
		return err
	}
	err = s.store.InTx(r.Context(), func(tx *store.Store) error {
		userID, err := tx.ConsumePasswordReset(r.Context(), auth.HashToken(in.Token))
		if err != nil {
			return err
		}
		if err := tx.SetPassword(r.Context(), userID, hash); err != nil {
			return err
		}
		return tx.RevokeAllRefreshTokens(r.Context(), userID)
	})
	if errors.Is(err, store.ErrInvalidToken) {
		return httpx.Unprocessable("invalid_reset_token", "this reset link is invalid or has expired")
	}
	if err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

// ---------------------------------------------------------------------------
// Current user
// ---------------------------------------------------------------------------

func (s *Server) getMe(w http.ResponseWriter, r *http.Request) error {
	u, err := s.store.UserByID(r.Context(), principal(r).UserID)
	if err != nil {
		return storeErr(err, "user")
	}
	httpx.JSON(w, 200, u)
	return nil
}

type updateMeReq struct {
	DisplayName     *string   `json:"displayName"`
	Phone           *string   `json:"phone"`
	Bio             *string   `json:"bio"`
	CityID          *string   `json:"cityId"`
	Locale          *string   `json:"locale"`
	Positions       *[]string `json:"positions"`
	SkillLevel      *string   `json:"skillLevel"`
	ExperienceYears *int      `json:"experienceYears"`
	PreferredFoot   *string   `json:"preferredFoot"`
	Role            *string   `json:"role"`
}

func (s *Server) updateMe(w http.ResponseWriter, r *http.Request) error {
	var in updateMeReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	me := principal(r)
	p := domain.Problems{}
	patch := &store.Patch{}
	if in.DisplayName != nil {
		v := strings.TrimSpace(*in.DisplayName)
		p.Check(domain.LenBetween(v, 2, 60), "displayName", domain.MsgInvalid)
		patch.Set("display_name", v)
	}
	if in.Phone != nil {
		v := strings.TrimSpace(*in.Phone)
		p.Check(v == "" || domain.ValidPhone(v), "phone", domain.MsgInvalid)
		patch.Set("phone", nullable(v))
	}
	if in.Bio != nil {
		v := strings.TrimSpace(*in.Bio)
		p.Check(domain.LenBetween(v, 0, 500), "bio", domain.MsgTooLong)
		patch.Set("bio", v)
	}
	if in.CityID != nil {
		if *in.CityID != "" {
			if _, err := s.store.CityByID(r.Context(), *in.CityID); err != nil {
				p.Check(false, "cityId", domain.MsgInvalid)
			}
		}
		patch.Set("city_id", nullable(*in.CityID))
	}
	if in.Locale != nil {
		p.Check(domain.In(*in.Locale, domain.Locales), "locale", domain.MsgInvalid)
		patch.Set("locale", *in.Locale)
	}
	if in.Positions != nil {
		p.Check(len(*in.Positions) <= 4 && domain.AllIn(*in.Positions, domain.Positions), "positions", domain.MsgInvalid)
		patch.Set("positions", dedupe(*in.Positions))
	}
	if in.SkillLevel != nil {
		p.Check(domain.In(*in.SkillLevel, domain.SkillLevels), "skillLevel", domain.MsgInvalid)
		patch.Set("skill_level", *in.SkillLevel)
	}
	if in.ExperienceYears != nil {
		p.Check(*in.ExperienceYears >= 0 && *in.ExperienceYears <= 60, "experienceYears", domain.MsgRange)
		patch.Set("experience_years", *in.ExperienceYears)
	}
	if in.PreferredFoot != nil {
		p.Check(*in.PreferredFoot == "" || domain.In(*in.PreferredFoot, domain.Feet), "preferredFoot", domain.MsgInvalid)
		patch.Set("preferred_foot", nullable(*in.PreferredFoot))
	}
	if in.Role != nil {
		// Self-service upgrade: a player can become a venue owner. Nothing else.
		p.Check(*in.Role == domain.RoleOwner || *in.Role == me.Role, "role", domain.MsgInvalid)
		if *in.Role == domain.RoleOwner && me.Role == domain.RolePlayer {
			patch.Set("role", domain.RoleOwner)
		}
	}
	if err := httpx.Validation(p); err != nil {
		return err
	}
	u, err := s.store.UpdateUser(r.Context(), me.UserID, patch)
	if err != nil {
		return storeErr(err, "user")
	}
	httpx.JSON(w, 200, u)
	return nil
}

type passwordConfirmReq struct {
	Password string `json:"password"`
}

func (s *Server) deleteMe(w http.ResponseWriter, r *http.Request) error {
	var in passwordConfirmReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	me := principal(r)
	u, err := s.store.UserByID(r.Context(), me.UserID)
	if err != nil {
		return storeErr(err, "user")
	}
	if ok, _ := auth.VerifyPassword(in.Password, u.PasswordHash); !ok {
		return &httpx.Error{Status: 403, Code: "wrong_password", Message: "password is incorrect"}
	}
	random, _, err := auth.NewOpaqueToken()
	if err != nil {
		return err
	}
	placeholder, err := auth.HashPassword(random)
	if err != nil {
		return err
	}
	if err := s.store.DeleteAccount(r.Context(), me.UserID, placeholder); err != nil {
		return storeErr(err, "user")
	}
	httpx.NoContent(w)
	return nil
}

type changePasswordReq struct {
	CurrentPassword string `json:"currentPassword"`
	NewPassword     string `json:"newPassword"`
}

func (s *Server) changePassword(w http.ResponseWriter, r *http.Request) error {
	var in changePasswordReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	me := principal(r)
	u, err := s.store.UserByID(r.Context(), me.UserID)
	if err != nil {
		return storeErr(err, "user")
	}
	if ok, _ := auth.VerifyPassword(in.CurrentPassword, u.PasswordHash); !ok {
		return &httpx.Error{Status: 403, Code: "wrong_password", Message: "current password is incorrect"}
	}
	if !domain.ValidPassword(in.NewPassword) {
		return httpx.Validation(map[string]string{"newPassword": domain.MsgTooShort})
	}
	hash, err := auth.HashPassword(in.NewPassword)
	if err != nil {
		return err
	}
	if err := s.store.SetPassword(r.Context(), me.UserID, hash); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) uploadAvatar(w http.ResponseWriter, r *http.Request) error {
	data, ct, ext, err := readUpload(r)
	if err != nil {
		return err
	}
	url, err := s.storage.Put(r.Context(), storage.NewKey("avatars", ext), ct, data)
	if err != nil {
		return err
	}
	patch := &store.Patch{}
	patch.Set("avatar_url", url)
	u, err := s.store.UpdateUser(r.Context(), principal(r).UserID, patch)
	if err != nil {
		return storeErr(err, "user")
	}
	httpx.JSON(w, 200, u)
	return nil
}

func readUpload(r *http.Request) ([]byte, string, string, error) {
	r.Body = http.MaxBytesReader(nil, r.Body, storage.MaxImageBytes+1<<16)
	if err := r.ParseMultipartForm(1 << 20); err != nil {
		return nil, "", "", httpx.BadRequest("expected multipart/form-data with a 'file' field (max 5 MB)")
	}
	f, _, err := r.FormFile("file")
	if err != nil {
		return nil, "", "", httpx.BadRequest("missing 'file' field")
	}
	defer f.Close()
	data, ct, ext, err := storage.ReadImage(f)
	if err != nil {
		return nil, "", "", httpx.Unprocessable("invalid_image", err.Error())
	}
	return data, ct, ext, nil
}

type deviceReq struct {
	Platform string `json:"platform"`
	Token    string `json:"token"`
}

func (s *Server) registerDevice(w http.ResponseWriter, r *http.Request) error {
	var in deviceReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	p := domain.Problems{}
	p.Check(domain.In(in.Platform, domain.DevicePlatforms), "platform", domain.MsgInvalid)
	p.Check(domain.LenBetween(in.Token, 8, 4096), "token", domain.MsgInvalid)
	if err := httpx.Validation(p); err != nil {
		return err
	}
	if err := s.store.UpsertDevice(r.Context(), principal(r).UserID, in.Platform, in.Token); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) unregisterDevice(w http.ResponseWriter, r *http.Request) error {
	var in deviceReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if err := s.store.DeleteDevice(r.Context(), principal(r).UserID, in.Token); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (s *Server) meta(w http.ResponseWriter, _ *http.Request) error {
	onlinePayments := s.payments != nil
	w.Header().Set("Cache-Control", "public, max-age=3600")
	httpx.JSON(w, 200, map[string]any{
		"positions":         domain.Positions,
		"skillLevels":       domain.SkillLevels,
		"gameSkillLevels":   domain.GameSkillLevels,
		"feet":              domain.Feet,
		"formats":           domain.Formats,
		"surfaces":          domain.Surfaces,
		"amenities":         domain.Amenities,
		"endorsementSkills": domain.EndorsementSkill,
		"slotLengths":       domain.SlotLengths,
		"locales":           domain.Locales,
		"currency":          "MAD",
		"onlinePayments":    onlinePayments,
	})
	return nil
}

func (s *Server) listCities(w http.ResponseWriter, r *http.Request) error {
	all := r.URL.Query().Get("all") == "true"
	cities, err := s.store.ListCities(r.Context(), !all)
	if err != nil {
		return err
	}
	w.Header().Set("Cache-Control", "public, max-age=600")
	httpx.JSON(w, 200, cities)
	return nil
}

func nullable(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func dedupe(in []string) []string {
	seen := map[string]bool{}
	out := []string{}
	for _, v := range in {
		if !seen[v] {
			seen[v] = true
			out = append(out, v)
		}
	}
	return out
}
