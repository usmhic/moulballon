package store

import (
	"context"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/domain"
)

// A published venue counts as suspended for as long as its owner's account is.
const venueStatus = `(CASE WHEN o.suspended_at IS NOT NULL AND v.status = 'published' THEN 'suspended' ELSE v.status END)`

func venueSelect(distance string, more ...string) string {
	if distance == "" {
		distance = "NULL::float8"
	}
	distance += " AS distance_km"
	for _, m := range more {
		distance += ", " + m
	}
	return `
	SELECT v.id, v.owner_id, v.name, v.description, v.address, v.city_id, v.lat, v.lng, v.phone, v.amenities,
		` + venueStatus + ` AS status, v.timezone, v.created_at, v.updated_at,
		(SELECT p.url FROM venue_photos p WHERE p.venue_id = v.id ORDER BY p.position, p.created_at LIMIT 1) AS cover_photo_url,
		(SELECT min(pi.price_per_hour_cents) FROM pitches pi WHERE pi.venue_id = v.id AND pi.active) AS min_price_cents,
		COALESCE((SELECT array_agg(DISTINCT pi.format ORDER BY pi.format) FROM pitches pi
		          WHERE pi.venue_id = v.id AND pi.active), '{}') AS formats,
		` + distance + `
	FROM venues v JOIN users o ON o.id = v.owner_id`
}

// VenueFilter narrows a venue search.
type VenueFilter struct {
	Lat, Lng *float64
	RadiusKm float64
	CityID   string
	Format   string
	Q        string
	Limit    int
	Offset   int
}

// SearchVenues lists published venues, nearest first when coordinates are given.
func (s *Store) SearchVenues(ctx context.Context, f VenueFilter) ([]domain.Venue, error) {
	a := &args{}
	where := "v.status = 'published' AND o.suspended_at IS NULL"
	order := "v.name"
	dist := ""
	if f.Lat != nil && f.Lng != nil {
		var within string
		dist, within = distanceExpr(a, *f.Lat, *f.Lng, f.RadiusKm, "v")
		where += " AND " + within
		order = "distance_km"
	}
	if f.CityID != "" {
		where += " AND v.city_id = " + a.add(f.CityID)
	}
	if f.Format != "" {
		where += " AND EXISTS (SELECT 1 FROM pitches pi WHERE pi.venue_id = v.id AND pi.active AND pi.format = " + a.add(f.Format) + ")"
	}
	if f.Q != "" {
		where += " AND (v.name ILIKE '%' || " + a.add(likeEscape(f.Q)) + " || '%' OR v.address ILIKE '%' || " + a.add(likeEscape(f.Q)) + " || '%')"
	}
	sql := venueSelect(dist) + " WHERE " + where + " ORDER BY " + order + ", v.id LIMIT " + a.add(f.Limit+1) + " OFFSET " + a.add(f.Offset)
	return many[domain.Venue](ctx, s.db, sql, a.vals...)
}

// VenueByID returns a venue regardless of status.
func (s *Store) VenueByID(ctx context.Context, id uuid.UUID) (domain.Venue, error) {
	return one[domain.Venue](ctx, s.db, venueSelect("")+" WHERE v.id = $1", id)
}

// OwnerVenues lists every venue of an owner.
func (s *Store) OwnerVenues(ctx context.Context, ownerID uuid.UUID) ([]domain.Venue, error) {
	return many[domain.Venue](ctx, s.db, venueSelect("")+" WHERE v.owner_id = $1 ORDER BY v.created_at DESC", ownerID)
}

// VenueDetail returns a venue with its pitches, photos and opening hours.
func (s *Store) VenueDetail(ctx context.Context, id uuid.UUID, includeInactive bool) (domain.VenueDetail, error) {
	var d domain.VenueDetail
	v, err := s.VenueByID(ctx, id)
	if err != nil {
		return d, err
	}
	d.Venue = v
	if err := s.db.QueryRow(ctx, `SELECT display_name FROM users WHERE id = $1`, v.OwnerID).Scan(&d.OwnerName); err != nil {
		return d, err
	}
	if d.Pitches, err = s.ListPitches(ctx, id, includeInactive); err != nil {
		return d, err
	}
	if d.Photos, err = s.ListPhotos(ctx, id); err != nil {
		return d, err
	}
	d.Hours, err = s.ListOpeningHours(ctx, id)
	return d, err
}

// VenueInput holds the editable fields of a venue.
type VenueInput struct {
	Name        string
	Description string
	Address     string
	CityID      string
	Lat, Lng    float64
	Phone       *string
	Amenities   []string
}

// CreateVenue inserts a draft venue.
func (s *Store) CreateVenue(ctx context.Context, ownerID uuid.UUID, in VenueInput) (domain.Venue, error) {
	var id uuid.UUID
	err := s.db.QueryRow(ctx, `
		INSERT INTO venues (owner_id, name, description, address, city_id, lat, lng, phone, amenities)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
		ownerID, in.Name, in.Description, in.Address, in.CityID, in.Lat, in.Lng, in.Phone, in.Amenities).Scan(&id)
	if isFKViolation(err) {
		return domain.Venue{}, ErrNotFound
	}
	if err != nil {
		return domain.Venue{}, err
	}
	return s.VenueByID(ctx, id)
}

// UpdateVenue applies a partial update.
func (s *Store) UpdateVenue(ctx context.Context, id uuid.UUID, p *Patch) (domain.Venue, error) {
	if !p.Empty() {
		sql, a := p.build("venues", "id", id, "")
		if _, err := s.db.Exec(ctx, sql, a...); err != nil {
			if isFKViolation(err) {
				return domain.Venue{}, ErrNotFound
			}
			return domain.Venue{}, err
		}
	}
	return s.VenueByID(ctx, id)
}

// ListOpeningHours returns a venue's weekly hours.
func (s *Store) ListOpeningHours(ctx context.Context, venueID uuid.UUID) ([]domain.OpeningHours, error) {
	m, err := s.OpeningHours(ctx, venueID)
	if err != nil {
		return nil, err
	}
	out := []domain.OpeningHours{}
	for wd := 0; wd < 7; wd++ {
		if h, ok := m[wd]; ok {
			out = append(out, domain.OpeningHours{Weekday: wd, OpensAt: domain.FormatHHMM(h.Opens), ClosesAt: domain.FormatHHMM(h.Closes)})
		}
	}
	return out, nil
}

// OpeningHours returns a venue's hours keyed by weekday.
func (s *Store) OpeningHours(ctx context.Context, venueID uuid.UUID) (map[int]domain.DayHours, error) {
	rows, err := s.db.Query(ctx, `SELECT weekday, opens_at, closes_at FROM opening_hours WHERE venue_id = $1`, venueID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	m := map[int]domain.DayHours{}
	for rows.Next() {
		var wd, o, c int16
		if err := rows.Scan(&wd, &o, &c); err != nil {
			return nil, err
		}
		m[int(wd)] = domain.DayHours{Opens: int(o), Closes: int(c)}
	}
	return m, rows.Err()
}

// SetOpeningHours replaces a venue's weekly hours.
func (s *Store) SetOpeningHours(ctx context.Context, venueID uuid.UUID, hours map[int]domain.DayHours) error {
	return s.InTx(ctx, func(tx *Store) error {
		if _, err := tx.db.Exec(ctx, `DELETE FROM opening_hours WHERE venue_id = $1`, venueID); err != nil {
			return err
		}
		for wd, h := range hours {
			if _, err := tx.db.Exec(ctx, `INSERT INTO opening_hours (venue_id, weekday, opens_at, closes_at) VALUES ($1, $2, $3, $4)`,
				venueID, wd, h.Opens, h.Closes); err != nil {
				return err
			}
		}
		_, err := tx.db.Exec(ctx, `UPDATE venues SET updated_at = now() WHERE id = $1`, venueID)
		return err
	})
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

// ListPhotos lists a venue's photos in display order.
func (s *Store) ListPhotos(ctx context.Context, venueID uuid.UUID) ([]domain.Photo, error) {
	return many[domain.Photo](ctx, s.db, `
		SELECT id, venue_id, url, storage_key, position, created_at FROM venue_photos
		WHERE venue_id = $1 ORDER BY position, created_at`, venueID)
}

// AddPhoto appends a photo to a venue.
func (s *Store) AddPhoto(ctx context.Context, venueID uuid.UUID, url, key string) (domain.Photo, error) {
	return one[domain.Photo](ctx, s.db, `
		INSERT INTO venue_photos (venue_id, url, storage_key, position)
		VALUES ($1, $2, $3, COALESCE((SELECT max(position) + 1 FROM venue_photos WHERE venue_id = $1), 0))
		RETURNING id, venue_id, url, storage_key, position, created_at`, venueID, url, key)
}

// CountPhotos counts a venue's photos.
func (s *Store) CountPhotos(ctx context.Context, venueID uuid.UUID) (int, error) {
	var n int
	err := s.db.QueryRow(ctx, `SELECT count(*) FROM venue_photos WHERE venue_id = $1`, venueID).Scan(&n)
	return n, err
}

// DeletePhoto removes a photo and returns its storage key.
func (s *Store) DeletePhoto(ctx context.Context, venueID, photoID uuid.UUID) (string, error) {
	var key string
	err := s.db.QueryRow(ctx, `DELETE FROM venue_photos WHERE id = $1 AND venue_id = $2 RETURNING storage_key`, photoID, venueID).Scan(&key)
	return key, mapErr(err)
}

// ---------------------------------------------------------------------------
// Pitches
// ---------------------------------------------------------------------------

const pitchCols = `id, venue_id, name, format, surface, covered, lit, price_per_hour_cents, slot_minutes, active, created_at`

// ListPitches lists a venue's pitches.
func (s *Store) ListPitches(ctx context.Context, venueID uuid.UUID, includeInactive bool) ([]domain.Pitch, error) {
	return many[domain.Pitch](ctx, s.db, `SELECT `+pitchCols+` FROM pitches
		WHERE venue_id = $1 AND (active OR $2) ORDER BY name`, venueID, includeInactive)
}

// PitchInput holds the editable fields of a pitch.
type PitchInput struct {
	Name              string
	Format            string
	Surface           string
	Covered           bool
	Lit               bool
	PricePerHourCents int
	SlotMinutes       int
}

// CreatePitch adds a pitch to a venue.
func (s *Store) CreatePitch(ctx context.Context, venueID uuid.UUID, in PitchInput) (domain.Pitch, error) {
	return one[domain.Pitch](ctx, s.db, `
		INSERT INTO pitches (venue_id, name, format, surface, covered, lit, price_per_hour_cents, slot_minutes)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING `+pitchCols,
		venueID, in.Name, in.Format, in.Surface, in.Covered, in.Lit, in.PricePerHourCents, in.SlotMinutes)
}

// UpdatePitch applies a partial update.
func (s *Store) UpdatePitch(ctx context.Context, id uuid.UUID, p *Patch) (domain.Pitch, error) {
	if p.Empty() {
		return one[domain.Pitch](ctx, s.db, `SELECT `+pitchCols+` FROM pitches WHERE id = $1`, id)
	}
	sql, a := p.build("pitches", "id", id, "")
	return one[domain.Pitch](ctx, s.db, sql+" RETURNING "+pitchCols, a...)
}

// DeletePitch deletes a pitch, or deactivates it when it has booking history.
func (s *Store) DeletePitch(ctx context.Context, id uuid.UUID) error {
	return s.InTx(ctx, func(tx *Store) error {
		var upcoming bool
		if err := tx.db.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM bookings WHERE pitch_id = $1
			AND status IN ('pending_payment', 'confirmed') AND ends_at > now())`, id).Scan(&upcoming); err != nil {
			return err
		}
		if upcoming {
			return ErrHasBookings
		}
		var history bool
		if err := tx.db.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM bookings WHERE pitch_id = $1)`, id).Scan(&history); err != nil {
			return err
		}
		var err error
		if history {
			_, err = tx.db.Exec(ctx, `UPDATE pitches SET active = false, updated_at = now() WHERE id = $1`, id)
		} else {
			_, err = tx.db.Exec(ctx, `DELETE FROM pitches WHERE id = $1`, id)
		}
		return err
	})
}

// PitchInfo is a pitch with the venue context needed for booking.
type PitchInfo struct {
	domain.Pitch
	VenueName   string    `db:"venue_name"`
	VenueStatus string    `db:"venue_status"`
	OwnerID     uuid.UUID `db:"owner_id"`
	Timezone    string    `db:"timezone"`
	CityID      string    `db:"city_id"`
	Lat         float64   `db:"lat"`
	Lng         float64   `db:"lng"`
}

// PitchInfo loads a pitch and its venue context.
func (s *Store) PitchInfo(ctx context.Context, id uuid.UUID) (PitchInfo, error) {
	return one[PitchInfo](ctx, s.db, `
		SELECT p.id, p.venue_id, p.name, p.format, p.surface, p.covered, p.lit, p.price_per_hour_cents,
			p.slot_minutes, p.active, p.created_at, v.name AS venue_name, `+venueStatus+` AS venue_status,
			v.owner_id, v.timezone, v.city_id, v.lat, v.lng
		FROM pitches p JOIN venues v ON v.id = p.venue_id JOIN users o ON o.id = v.owner_id WHERE p.id = $1`, id)
}

// BusyIntervals returns active bookings and closures of a pitch overlapping [from, to).
func (s *Store) BusyIntervals(ctx context.Context, pitchID uuid.UUID, from, to time.Time) ([]domain.Interval, error) {
	rows, err := s.db.Query(ctx, `
		SELECT starts_at, ends_at FROM bookings
		WHERE pitch_id = $1 AND status IN ('pending_payment', 'confirmed') AND starts_at < $3 AND ends_at > $2
		UNION ALL
		SELECT starts_at, ends_at FROM pitch_closures
		WHERE pitch_id = $1 AND starts_at < $3 AND ends_at > $2`, pitchID, from, to)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Interval
	for rows.Next() {
		var iv domain.Interval
		if err := rows.Scan(&iv.Start, &iv.End); err != nil {
			return nil, err
		}
		out = append(out, iv)
	}
	return out, rows.Err()
}

// ---------------------------------------------------------------------------
// Closures
// ---------------------------------------------------------------------------

// CreateClosure blocks a pitch for a period. Fails if it overlaps an active booking.
func (s *Store) CreateClosure(ctx context.Context, pitchID, by uuid.UUID, start, end time.Time, reason string) (domain.Closure, error) {
	var c domain.Closure
	err := s.InTx(ctx, func(tx *Store) error {
		var clash bool
		if err := tx.db.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM bookings WHERE pitch_id = $1
			AND status IN ('pending_payment', 'confirmed') AND starts_at < $3 AND ends_at > $2)`, pitchID, start, end).Scan(&clash); err != nil {
			return err
		}
		if clash {
			return ErrSlotTaken
		}
		var err error
		c, err = one[domain.Closure](ctx, tx.db, `
			INSERT INTO pitch_closures (pitch_id, starts_at, ends_at, reason, created_by) VALUES ($1, $2, $3, $4, $5)
			RETURNING id, pitch_id, starts_at, ends_at, reason, created_at`, pitchID, start, end, reason, by)
		return err
	})
	return c, err
}

// ListClosures lists closures of a pitch ending after `from`.
func (s *Store) ListClosures(ctx context.Context, pitchID uuid.UUID, from time.Time) ([]domain.Closure, error) {
	return many[domain.Closure](ctx, s.db, `
		SELECT id, pitch_id, starts_at, ends_at, reason, created_at FROM pitch_closures
		WHERE pitch_id = $1 AND ends_at > $2 ORDER BY starts_at`, pitchID, from)
}

// DeleteClosure removes a closure of the pitch.
func (s *Store) DeleteClosure(ctx context.Context, pitchID, id uuid.UUID) error {
	tag, err := s.db.Exec(ctx, `DELETE FROM pitch_closures WHERE id = $1 AND pitch_id = $2`, id, pitchID)
	if err == nil && tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return err
}
