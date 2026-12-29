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
	"github.com/usmhic/moulballon/api/internal/storage"
	"github.com/usmhic/moulballon/api/internal/store"
)

// MaxVenuePhotos caps the gallery of a venue.
const MaxVenuePhotos = 12

func (s *Server) searchVenues(w http.ResponseWriter, r *http.Request) error {
	q := httpx.NewQuery(r)
	limit, offset := q.Page()
	f := store.VenueFilter{
		Lat:      q.Float("lat"),
		Lng:      q.Float("lng"),
		RadiusKm: float64(q.Int("radiusKm", 15, 1, 200)),
		CityID:   q.Str("cityId"),
		Format:   q.OneOf("format", domain.Formats...),
		Q:        q.Str("q"),
		Limit:    limit,
		Offset:   offset,
	}
	if err := q.Err(); err != nil {
		return err
	}
	if err := checkCoords(f.Lat, f.Lng); err != nil {
		return err
	}
	rows, err := s.store.SearchVenues(r.Context(), f)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, domain.NewPage(rows, limit, offset))
	return nil
}

// checkCoords requires lat and lng to be given together and valid.
func checkCoords(lat, lng *float64) error {
	if (lat == nil) != (lng == nil) {
		return httpx.BadRequest("lat and lng must be given together")
	}
	if lat != nil && !domain.ValidLatLng(*lat, *lng) {
		return httpx.BadRequest("lat/lng out of range")
	}
	return nil
}

func canManage(r *http.Request, ownerID uuid.UUID) bool {
	p, ok := principalOK(r)
	return ok && (p.UserID == ownerID || isAdmin(p))
}

// ownedVenue loads a venue the caller manages.
func (s *Server) ownedVenue(r *http.Request) (domain.Venue, error) {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return domain.Venue{}, err
	}
	v, err := s.store.VenueByID(r.Context(), id)
	if err != nil {
		return v, storeErr(err, "venue")
	}
	if !canManage(r, v.OwnerID) {
		return v, httpx.Forbidden()
	}
	return v, nil
}

// ownedPitch loads a pitch whose venue the caller manages.
func (s *Server) ownedPitch(r *http.Request) (store.PitchInfo, error) {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return store.PitchInfo{}, err
	}
	p, err := s.store.PitchInfo(r.Context(), id)
	if err != nil {
		return p, storeErr(err, "pitch")
	}
	if !canManage(r, p.OwnerID) {
		return p, httpx.Forbidden()
	}
	return p, nil
}

type venueReq struct {
	Name        *string   `json:"name"`
	Description *string   `json:"description"`
	Address     *string   `json:"address"`
	CityID      *string   `json:"cityId"`
	Lat         *float64  `json:"lat"`
	Lng         *float64  `json:"lng"`
	Phone       *string   `json:"phone"`
	Amenities   *[]string `json:"amenities"`
	Status      *string   `json:"status"`
}

// validate checks the fields that are present; create requires the core ones.
func (s *Server) validateVenue(ctx context.Context, in *venueReq, create bool) domain.Problems {
	p := domain.Problems{}
	trim := func(v *string) {
		if v != nil {
			*v = strings.TrimSpace(*v)
		}
	}
	trim(in.Name)
	trim(in.Description)
	trim(in.Address)
	trim(in.Phone)
	if create {
		p.Check(in.Name != nil, "name", domain.MsgRequired)
		p.Check(in.Address != nil, "address", domain.MsgRequired)
		p.Check(in.CityID != nil, "cityId", domain.MsgRequired)
		p.Check(in.Lat != nil && in.Lng != nil, "lat", domain.MsgRequired)
	}
	if in.Name != nil {
		p.Check(domain.LenBetween(*in.Name, 3, 80), "name", domain.MsgInvalid)
	}
	if in.Description != nil {
		p.Check(domain.LenBetween(*in.Description, 0, 2000), "description", domain.MsgTooLong)
	}
	if in.Address != nil {
		p.Check(domain.LenBetween(*in.Address, 5, 200), "address", domain.MsgInvalid)
	}
	if in.CityID != nil {
		_, err := s.store.CityByID(ctx, *in.CityID)
		p.Check(err == nil, "cityId", domain.MsgInvalid)
	}
	if (in.Lat == nil) != (in.Lng == nil) {
		p.Check(false, "lat", domain.MsgRequired)
	} else if in.Lat != nil {
		p.Check(domain.ValidLatLng(*in.Lat, *in.Lng), "lat", domain.MsgInvalid)
	}
	if in.Phone != nil {
		p.Check(*in.Phone == "" || domain.ValidPhone(*in.Phone), "phone", domain.MsgInvalid)
	}
	if in.Amenities != nil {
		p.Check(domain.AllIn(*in.Amenities, domain.Amenities), "amenities", domain.MsgInvalid)
	}
	return p
}

func (s *Server) createVenue(w http.ResponseWriter, r *http.Request) error {
	var in venueReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	p := s.validateVenue(r.Context(), &in, true)
	p.Check(in.Status == nil, "status", domain.MsgInvalid)
	if err := httpx.Validation(p); err != nil {
		return err
	}
	vi := store.VenueInput{
		Name: *in.Name, Address: *in.Address, CityID: *in.CityID, Lat: *in.Lat, Lng: *in.Lng, Amenities: []string{},
	}
	if in.Description != nil {
		vi.Description = *in.Description
	}
	if in.Phone != nil {
		vi.Phone = nullable(*in.Phone)
	}
	if in.Amenities != nil {
		vi.Amenities = dedupe(*in.Amenities)
	}
	v, err := s.store.CreateVenue(r.Context(), principal(r).UserID, vi)
	if err != nil {
		return storeErr(err, "city")
	}
	httpx.JSON(w, http.StatusCreated, v)
	return nil
}

func (s *Server) getVenue(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	v, err := s.store.VenueByID(r.Context(), id)
	if err != nil {
		return storeErr(err, "venue")
	}
	manager := canManage(r, v.OwnerID)
	if v.Status != "published" && !manager {
		return httpx.NotFound("venue")
	}
	d, err := s.store.VenueDetail(r.Context(), id, manager)
	if err != nil {
		return storeErr(err, "venue")
	}
	httpx.JSON(w, 200, d)
	return nil
}

func (s *Server) updateVenue(w http.ResponseWriter, r *http.Request) error {
	v, err := s.ownedVenue(r)
	if err != nil {
		return err
	}
	var in venueReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	p := s.validateVenue(r.Context(), &in, false)
	patch := &store.Patch{}
	if in.Name != nil {
		patch.Set("name", *in.Name)
	}
	if in.Description != nil {
		patch.Set("description", *in.Description)
	}
	if in.Address != nil {
		patch.Set("address", *in.Address)
	}
	if in.CityID != nil {
		patch.Set("city_id", *in.CityID)
	}
	if in.Lat != nil && in.Lng != nil {
		patch.Set("lat", *in.Lat)
		patch.Set("lng", *in.Lng)
	}
	if in.Phone != nil {
		patch.Set("phone", nullable(*in.Phone))
	}
	if in.Amenities != nil {
		patch.Set("amenities", dedupe(*in.Amenities))
	}
	if in.Status != nil && *in.Status != v.Status {
		// Owners toggle draft <-> published; suspension is an admin decision.
		ok := (*in.Status == "draft" || *in.Status == "published") && (v.Status != "suspended" || isAdmin(principal(r)))
		p.Check(ok, "status", domain.MsgInvalid)
		if ok && *in.Status == "published" {
			if err := s.checkPublishable(r.Context(), v.ID); err != nil {
				return err
			}
		}
		patch.Set("status", *in.Status)
	}
	if err := httpx.Validation(p); err != nil {
		return err
	}
	var out domain.Venue
	update := func(tx *store.Store) (err error) {
		out, err = tx.UpdateVenue(r.Context(), v.ID, patch)
		return err
	}
	if overrides(r, v.OwnerID) {
		err = s.adminDo(r, domain.ActionVenueEdited, v.ID.String(), v.Name, "", update)
	} else {
		err = update(s.store)
	}
	if err != nil {
		return storeErr(err, "venue")
	}
	httpx.JSON(w, 200, out)
	return nil
}

// checkPublishable requires at least one active pitch and opening hours.
func (s *Server) checkPublishable(ctx context.Context, venueID uuid.UUID) error {
	pitches, err := s.store.ListPitches(ctx, venueID, false)
	if err != nil {
		return err
	}
	hours, err := s.store.OpeningHours(ctx, venueID)
	if err != nil {
		return err
	}
	if len(pitches) == 0 || len(hours) == 0 {
		return httpx.Unprocessable("venue_incomplete", "add at least one pitch and your opening hours before publishing")
	}
	return nil
}

type hoursReq struct {
	Hours []domain.OpeningHours `json:"hours"`
}

func (s *Server) setHours(w http.ResponseWriter, r *http.Request) error {
	v, err := s.ownedVenue(r)
	if err != nil {
		return err
	}
	var in hoursReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	hours, err := parseHours(in.Hours)
	if err != nil {
		return err
	}
	if err := s.store.SetOpeningHours(r.Context(), v.ID, hours); err != nil {
		return err
	}
	list, err := s.store.ListOpeningHours(r.Context(), v.ID)
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

func parseHours(in []domain.OpeningHours) (map[int]domain.DayHours, error) {
	hours := map[int]domain.DayHours{}
	for _, h := range in {
		if h.Weekday < 0 || h.Weekday > 6 {
			return nil, httpx.Validation(map[string]string{"hours": domain.MsgInvalid})
		}
		if _, dup := hours[h.Weekday]; dup {
			return nil, httpx.Validation(map[string]string{"hours": "duplicate_weekday"})
		}
		o, err1 := domain.ParseHHMM(h.OpensAt)
		c, err2 := domain.ParseHHMM(h.ClosesAt)
		if err1 != nil || err2 != nil || c-o < 60 {
			return nil, httpx.Validation(map[string]string{"hours": domain.MsgInvalid})
		}
		hours[h.Weekday] = domain.DayHours{Opens: o, Closes: c}
	}
	return hours, nil
}

func (s *Server) uploadPhoto(w http.ResponseWriter, r *http.Request) error {
	v, err := s.ownedVenue(r)
	if err != nil {
		return err
	}
	n, err := s.store.CountPhotos(r.Context(), v.ID)
	if err != nil {
		return err
	}
	if n >= MaxVenuePhotos {
		return httpx.Unprocessable("too_many_photos", "a venue can have at most 12 photos")
	}
	data, ct, ext, err := readUpload(r)
	if err != nil {
		return err
	}
	key := storage.NewKey("venues/"+v.ID.String(), ext)
	url, err := s.storage.Put(r.Context(), key, ct, data)
	if err != nil {
		return err
	}
	photo, err := s.store.AddPhoto(r.Context(), v.ID, url, key)
	if err != nil {
		s.deleteObject(key)
		return err
	}
	httpx.JSON(w, http.StatusCreated, photo)
	return nil
}

func (s *Server) deletePhoto(w http.ResponseWriter, r *http.Request) error {
	v, err := s.ownedVenue(r)
	if err != nil {
		return err
	}
	photoID, err := httpx.PathUUID(r, "photoId")
	if err != nil {
		return err
	}
	key, err := s.store.DeletePhoto(r.Context(), v.ID, photoID)
	if err != nil {
		return storeErr(err, "photo")
	}
	s.deleteObject(key)
	httpx.NoContent(w)
	return nil
}

func (s *Server) deleteObject(key string) {
	s.bg(func(ctx context.Context) {
		if err := s.storage.Delete(ctx, key); err != nil {
			s.log.ErrorContext(ctx, "delete stored object", "key", key, "err", err)
		}
	})
}

type pitchReq struct {
	Name              *string `json:"name"`
	Format            *string `json:"format"`
	Surface           *string `json:"surface"`
	Covered           *bool   `json:"covered"`
	Lit               *bool   `json:"lit"`
	PricePerHourCents *int    `json:"pricePerHourCents"`
	SlotMinutes       *int    `json:"slotMinutes"`
	Active            *bool   `json:"active"`
}

func (in *pitchReq) validate(create bool) domain.Problems {
	p := domain.Problems{}
	if create {
		p.Check(in.Name != nil, "name", domain.MsgRequired)
		p.Check(in.Format != nil, "format", domain.MsgRequired)
		p.Check(in.Surface != nil, "surface", domain.MsgRequired)
		p.Check(in.PricePerHourCents != nil, "pricePerHourCents", domain.MsgRequired)
	}
	if in.Name != nil {
		*in.Name = strings.TrimSpace(*in.Name)
		p.Check(domain.LenBetween(*in.Name, 1, 60), "name", domain.MsgInvalid)
	}
	if in.Format != nil {
		p.Check(domain.In(*in.Format, domain.Formats), "format", domain.MsgInvalid)
	}
	if in.Surface != nil {
		p.Check(domain.In(*in.Surface, domain.Surfaces), "surface", domain.MsgInvalid)
	}
	if in.PricePerHourCents != nil {
		p.Check(*in.PricePerHourCents >= 0 && *in.PricePerHourCents <= 1_000_000, "pricePerHourCents", domain.MsgRange)
	}
	if in.SlotMinutes != nil {
		p.Check(domain.In(*in.SlotMinutes, domain.SlotLengths), "slotMinutes", domain.MsgInvalid)
	}
	return p
}

func (s *Server) createPitch(w http.ResponseWriter, r *http.Request) error {
	v, err := s.ownedVenue(r)
	if err != nil {
		return err
	}
	var in pitchReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	p := in.validate(true)
	p.Check(in.Active == nil, "active", domain.MsgInvalid)
	if err := httpx.Validation(p); err != nil {
		return err
	}
	pi := store.PitchInput{
		Name: *in.Name, Format: *in.Format, Surface: *in.Surface, PricePerHourCents: *in.PricePerHourCents, SlotMinutes: 60,
	}
	if in.Covered != nil {
		pi.Covered = *in.Covered
	}
	if in.Lit != nil {
		pi.Lit = *in.Lit
	}
	if in.SlotMinutes != nil {
		pi.SlotMinutes = *in.SlotMinutes
	}
	pitch, err := s.store.CreatePitch(r.Context(), v.ID, pi)
	if err != nil {
		return err
	}
	httpx.JSON(w, http.StatusCreated, pitch)
	return nil
}

func (s *Server) updatePitch(w http.ResponseWriter, r *http.Request) error {
	pitch, err := s.ownedPitch(r)
	if err != nil {
		return err
	}
	var in pitchReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	if err := httpx.Validation(in.validate(false)); err != nil {
		return err
	}
	patch := &store.Patch{}
	set := func(col string, v any, ok bool) {
		if ok {
			patch.Set(col, v)
		}
	}
	set("name", deref(in.Name), in.Name != nil)
	set("format", deref(in.Format), in.Format != nil)
	set("surface", deref(in.Surface), in.Surface != nil)
	set("covered", deref(in.Covered), in.Covered != nil)
	set("lit", deref(in.Lit), in.Lit != nil)
	set("price_per_hour_cents", deref(in.PricePerHourCents), in.PricePerHourCents != nil)
	set("slot_minutes", deref(in.SlotMinutes), in.SlotMinutes != nil)
	set("active", deref(in.Active), in.Active != nil)
	out, err := s.store.UpdatePitch(r.Context(), pitch.ID, patch)
	if err != nil {
		return storeErr(err, "pitch")
	}
	httpx.JSON(w, 200, out)
	return nil
}

func (s *Server) deletePitch(w http.ResponseWriter, r *http.Request) error {
	pitch, err := s.ownedPitch(r)
	if err != nil {
		return err
	}
	if err := s.store.DeletePitch(r.Context(), pitch.ID); err != nil {
		return storeErr(err, "pitch")
	}
	httpx.NoContent(w)
	return nil
}

type availabilityResp struct {
	PitchID     uuid.UUID     `json:"pitchId"`
	Date        string        `json:"date"`
	Timezone    string        `json:"timezone"`
	SlotMinutes int           `json:"slotMinutes"`
	Slots       []domain.Slot `json:"slots"`
}

func (s *Server) availability(w http.ResponseWriter, r *http.Request) error {
	id, err := httpx.PathUUID(r, "id")
	if err != nil {
		return err
	}
	pitch, err := s.store.PitchInfo(r.Context(), id)
	if err != nil {
		return storeErr(err, "pitch")
	}
	if (!pitch.Active || pitch.VenueStatus != "published") && !canManage(r, pitch.OwnerID) {
		return httpx.NotFound("pitch")
	}
	loc := location(pitch.Timezone)
	now := s.now()
	day := now.In(loc)
	if ds := r.URL.Query().Get("date"); ds != "" {
		if day, err = domain.ParseDate(ds, loc); err != nil {
			return httpx.BadRequest("date must be YYYY-MM-DD")
		}
	}
	dayStart := domain.LocalTime(day, 0, loc)
	if dayStart.After(now.AddDate(0, 0, domain.MaxAdvanceBookingDays)) || dayStart.Before(now.AddDate(0, 0, -1)) {
		return httpx.Unprocessable("date_out_of_range", "availability is only published for the next 60 days")
	}
	hours, err := s.store.OpeningHours(r.Context(), pitch.VenueID)
	if err != nil {
		return err
	}
	var today *domain.DayHours
	if h, ok := hours[int(dayStart.Weekday())]; ok {
		today = &h
	}
	busy, err := s.store.BusyIntervals(r.Context(), pitch.ID, dayStart, dayStart.AddDate(0, 0, 1).Add(time.Hour))
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, availabilityResp{
		PitchID:     pitch.ID,
		Date:        dayStart.Format(time.DateOnly),
		Timezone:    loc.String(),
		SlotMinutes: pitch.SlotMinutes,
		Slots:       domain.Slots(dayStart, loc, today, pitch.SlotMinutes, pitch.PricePerHourCents, busy, now),
	})
	return nil
}

func (s *Server) listClosures(w http.ResponseWriter, r *http.Request) error {
	pitch, err := s.ownedPitch(r)
	if err != nil {
		return err
	}
	list, err := s.store.ListClosures(r.Context(), pitch.ID, s.now())
	if err != nil {
		return err
	}
	httpx.JSON(w, 200, list)
	return nil
}

type closureReq struct {
	StartsAt time.Time `json:"startsAt"`
	EndsAt   time.Time `json:"endsAt"`
	Reason   string    `json:"reason"`
}

func (s *Server) createClosure(w http.ResponseWriter, r *http.Request) error {
	pitch, err := s.ownedPitch(r)
	if err != nil {
		return err
	}
	var in closureReq
	if err := httpx.Decode(r, &in); err != nil {
		return err
	}
	in.Reason = strings.TrimSpace(in.Reason)
	p := domain.Problems{}
	p.Check(!in.StartsAt.IsZero(), "startsAt", domain.MsgRequired)
	p.Check(in.EndsAt.After(in.StartsAt) && in.EndsAt.After(s.now()), "endsAt", domain.MsgInvalid)
	p.Check(in.EndsAt.Sub(in.StartsAt) <= 90*24*time.Hour, "endsAt", domain.MsgRange)
	p.Check(domain.LenBetween(in.Reason, 0, 200), "reason", domain.MsgTooLong)
	if err := httpx.Validation(p); err != nil {
		return err
	}
	c, err := s.store.CreateClosure(r.Context(), pitch.ID, principal(r).UserID, in.StartsAt, in.EndsAt, in.Reason)
	if err != nil {
		if errors.Is(err, store.ErrSlotTaken) {
			return httpx.Conflict("overlaps_booking", "this period overlaps an existing booking; cancel it first")
		}
		return err
	}
	httpx.JSON(w, http.StatusCreated, c)
	return nil
}

func (s *Server) deleteClosure(w http.ResponseWriter, r *http.Request) error {
	pitch, err := s.ownedPitch(r)
	if err != nil {
		return err
	}
	id, err := httpx.PathUUID(r, "closureId")
	if err != nil {
		return err
	}
	if err := s.store.DeleteClosure(r.Context(), pitch.ID, id); err != nil {
		return storeErr(err, "closure")
	}
	httpx.NoContent(w)
	return nil
}

func deref[T any](p *T) T {
	if p == nil {
		var zero T
		return zero
	}
	return *p
}
