// Package seed loads demo data for local development: a venue owner with
// venues in Tangier, Casablanca, Rabat, Marrakech and Agadir, a handful of
// players, public games across those cities and a group.
// Every account uses the password "demo-password". Venue names are fictional.
package seed

import (
	"context"
	"errors"
	"log/slog"
	"time"

	"github.com/google/uuid"

	"github.com/usmhic/moulballon/api/internal/auth"
	"github.com/usmhic/moulballon/api/internal/domain"
	"github.com/usmhic/moulballon/api/internal/store"
)

// Password is the password of every demo account.
const Password = "demo-password"

type demoUser struct {
	email, name, role, skill, city string
	positions                      []string
}

var users = []demoUser{
	{"admin@moulballon.test", "Admin Moul Ballon", domain.RoleAdmin, "intermediate", "casablanca", nil},
	{"owner@moulballon.test", "Karim Benali", domain.RoleOwner, "advanced", "tangier", []string{"defender"}},
	{"yassine@moulballon.test", "Yassine El Amrani", domain.RolePlayer, "advanced", "tangier", []string{"forward"}},
	{"salma@moulballon.test", "Salma Idrissi", domain.RolePlayer, "competitive", "casablanca", []string{"midfielder"}},
	{"amine@moulballon.test", "Amine Tazi", domain.RolePlayer, "intermediate", "tangier", []string{"goalkeeper"}},
	{"hamza@moulballon.test", "Hamza Ouazzani", domain.RolePlayer, "beginner", "rabat", []string{"defender", "midfielder"}},
	{"nora@moulballon.test", "Nora Alaoui", domain.RolePlayer, "intermediate", "marrakech", []string{"forward", "midfielder"}},
	{"newowner@moulballon.test", "Rachid Lahlou", domain.RoleOwner, "beginner", "meknes", nil}, // no venue yet
}

type demoVenue struct {
	city, name, address, description string
	lat, lng                         float64
	amenities                        []string
	pitches                          []store.PitchInput
}

var venues = []demoVenue{
	{"tangier", "Corniche Five Arena", "Avenue Mohammed VI, Malabata, Tanger",
		"Trois terrains synthétiques éclairés face à la baie, avec vestiaires, douches et un café pour l'après-match.",
		35.7766, -5.7765,
		[]string{"parking", "showers", "changing_rooms", "lighting", "cafe"},
		[]store.PitchInput{
			{Name: "Terrain A", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 30000, SlotMinutes: 60},
			{Name: "Terrain B", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 30000, SlotMinutes: 60},
			{Name: "Grand terrain", Format: "7v7", Surface: "artificial_turf", Lit: true, PricePerHourCents: 50000, SlotMinutes: 90},
		}},
	{"tangier", "Boukhalef Sport Park", "Route de l'aéroport, Boukhalef, Tanger",
		"Un terrain à 6 et un grand terrain en gazon naturel pour les matchs à 11. Location de ballons et de chasubles sur place.",
		35.7345, -5.8930,
		[]string{"parking", "lighting", "equipment_rental", "prayer_room"},
		[]store.PitchInput{
			{Name: "Pitch 1", Format: "6v6", Surface: "artificial_turf", Lit: true, PricePerHourCents: 35000, SlotMinutes: 60},
			{Name: "Stadium", Format: "11v11", Surface: "natural_grass", Lit: true, PricePerHourCents: 120000, SlotMinutes: 90},
		}},
	{"tangier", "Mesnana Indoor Futsal", "Quartier Mesnana, Tanger",
		"Salle de futsal couverte, idéale les jours de pluie. Wi-Fi et trousse de secours sur place.",
		35.7560, -5.8560,
		[]string{"changing_rooms", "showers", "wifi", "first_aid"},
		[]store.PitchInput{
			{Name: "Salle 1", Format: "5v5", Surface: "futsal_court", Covered: true, Lit: true, PricePerHourCents: 40000, SlotMinutes: 60},
		}},
	{"casablanca", "Ain Diab Five", "Boulevard de la Corniche, Aïn Diab, Casablanca",
		"Quatre terrains à 5 sur le toit, à deux pas de l'océan. Ouvert tard en semaine.",
		33.5925, -7.6700,
		[]string{"parking", "showers", "changing_rooms", "lighting", "cafe", "wifi"},
		[]store.PitchInput{
			{Name: "Terrain 1", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 40000, SlotMinutes: 60},
			{Name: "Terrain 2", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 40000, SlotMinutes: 60},
		}},
	{"casablanca", "Maarif Futsal Club", "Rue Abou Al Waqt Khalaf, Maârif, Casablanca",
		"Salle de futsal climatisée au cœur du Maârif, avec tribune et vestiaires.",
		33.5850, -7.6320,
		[]string{"changing_rooms", "showers", "first_aid"},
		[]store.PitchInput{
			{Name: "Salle principale", Format: "5v5", Surface: "futsal_court", Covered: true, Lit: true, PricePerHourCents: 45000, SlotMinutes: 60},
		}},
	{"rabat", "Agdal Sport Center", "Avenue de France, Agdal, Rabat",
		"Un terrain à 7 et un terrain à 5 en synthétique, près de la gare de l'Agdal.",
		33.9990, -6.8530,
		[]string{"parking", "lighting", "changing_rooms", "equipment_rental"},
		[]store.PitchInput{
			{Name: "Terrain à 7", Format: "7v7", Surface: "artificial_turf", Lit: true, PricePerHourCents: 45000, SlotMinutes: 90},
			{Name: "Terrain à 5", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 30000, SlotMinutes: 60},
		}},
	{"marrakech", "Gueliz Foot Park", "Avenue Mohammed V, Guéliz, Marrakech",
		"Trois terrains éclairés pour jouer quand la chaleur tombe, et un café avec terrasse.",
		31.6370, -8.0100,
		[]string{"parking", "lighting", "cafe", "prayer_room"},
		[]store.PitchInput{
			{Name: "Terrain A", Format: "6v6", Surface: "artificial_turf", Lit: true, PricePerHourCents: 35000, SlotMinutes: 60},
			{Name: "Terrain B", Format: "6v6", Surface: "artificial_turf", Lit: true, PricePerHourCents: 35000, SlotMinutes: 60},
		}},
	{"agadir", "Agadir Beach Arena", "Boulevard du 20 Août, Agadir",
		"Deux terrains à 5 face à la plage, éclairés le soir. Douches et location de chasubles.",
		30.4150, -9.6000,
		[]string{"showers", "lighting", "equipment_rental"},
		[]store.PitchInput{
			{Name: "Plage", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 25000, SlotMinutes: 60},
			{Name: "Synthétique", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 30000, SlotMinutes: 60},
		}},
}

// Run inserts the demo data. It does nothing when it was already loaded.
func Run(ctx context.Context, st *store.Store, log *slog.Logger) error {
	if _, err := st.UserByEmail(ctx, users[1].email); err == nil {
		log.Info("demo data already present; nothing to do")
		return nil
	} else if !errors.Is(err, store.ErrNotFound) {
		return err
	}
	hash, err := auth.HashPassword(Password)
	if err != nil {
		return err
	}
	city := "tangier" // the group's city
	ids := make([]uuid.UUID, len(users))
	for i, u := range users {
		created, err := st.CreateUser(ctx, store.NewUser{
			Email: u.email, PasswordHash: hash, DisplayName: u.name, Role: u.role, CityID: &u.city, Locale: "fr",
		})
		if err != nil {
			return err
		}
		p := &store.Patch{}
		p.Set("skill_level", u.skill)
		positions := u.positions
		if positions == nil {
			positions = []string{}
		}
		p.Set("positions", positions)
		p.Set("experience_years", 3+i)
		if _, err := st.UpdateUser(ctx, created.ID, p); err != nil {
			return err
		}
		ids[i] = created.ID
	}
	owner := ids[1]

	everyDay := map[int]domain.DayHours{}
	for wd := range 7 {
		everyDay[wd] = domain.DayHours{Opens: 9 * 60, Closes: 24 * 60}
	}
	var venueIDs []uuid.UUID
	var pitches []domain.Pitch
	for _, v := range venues {
		created, err := st.CreateVenue(ctx, owner, store.VenueInput{
			Name: v.name, Address: v.address, CityID: v.city, Lat: v.lat, Lng: v.lng, Amenities: v.amenities,
			Description: v.description,
		})
		if err != nil {
			return err
		}
		for _, pi := range v.pitches {
			pitch, err := st.CreatePitch(ctx, created.ID, pi)
			if err != nil {
				return err
			}
			pitches = append(pitches, pitch)
		}
		if err := st.SetOpeningHours(ctx, created.ID, everyDay); err != nil {
			return err
		}
		p := &store.Patch{}
		p.Set("status", "published")
		if _, err := st.UpdateVenue(ctx, created.ID, p); err != nil {
			return err
		}
		venueIDs = append(venueIDs, created.ID)
	}

	loc, _ := time.LoadLocation(domain.DefaultTimezone)
	day := time.Now().In(loc)
	at := func(days, hour int) time.Time {
		return time.Date(day.Year(), day.Month(), day.Day()+days, hour, 0, 0, 0, loc)
	}
	games := []store.NewGame{
		{OrganizerID: ids[2], Title: "Match du soir à Malabata", StartsAt: at(1, 20), DurationMinutes: 60, Format: "5v5",
			SkillLevel: "intermediate", MaxPlayers: 10, VenueID: &venueIDs[0], LocationName: venues[0].name,
			Lat: venues[0].lat, Lng: venues[0].lng, PricePerPlayerCents: 3000},
		{OrganizerID: ids[3], Title: "Futsal compétitif", StartsAt: at(2, 21), DurationMinutes: 60, Format: "5v5",
			SkillLevel: "advanced", MaxPlayers: 10, VenueID: &venueIDs[2], LocationName: venues[2].name,
			Lat: venues[2].lat, Lng: venues[2].lng, PricePerPlayerCents: 4000},
		{OrganizerID: ids[4], Title: "Sunday 11-a-side", StartsAt: at(4, 10), DurationMinutes: 90, Format: "11v11",
			SkillLevel: "any", MaxPlayers: 22, VenueID: &venueIDs[1], LocationName: venues[1].name,
			Lat: venues[1].lat, Lng: venues[1].lng, PricePerPlayerCents: 5500},
		{OrganizerID: ids[6], Title: "Beach football Merkala", StartsAt: at(3, 18), DurationMinutes: 90, Format: "6v6",
			SkillLevel: "beginner", MaxPlayers: 12, LocationName: "Plage Merkala", Lat: 35.7882, Lng: -5.8291},
		{OrganizerID: ids[3], Title: "Five du jeudi à Aïn Diab", StartsAt: at(2, 20), DurationMinutes: 60, Format: "5v5",
			SkillLevel: "intermediate", MaxPlayers: 10, VenueID: &venueIDs[3], LocationName: venues[3].name,
			Lat: venues[3].lat, Lng: venues[3].lng, PricePerPlayerCents: 4000, CityID: "casablanca"},
		{OrganizerID: ids[5], Title: "Foot à 7 à l'Agdal", StartsAt: at(3, 19), DurationMinutes: 90, Format: "7v7",
			SkillLevel: "any", MaxPlayers: 14, VenueID: &venueIDs[5], LocationName: venues[5].name,
			Lat: venues[5].lat, Lng: venues[5].lng, PricePerPlayerCents: 3500, CityID: "rabat"},
		{OrganizerID: ids[6], Title: "Gueliz evening six-a-side", StartsAt: at(1, 21), DurationMinutes: 60, Format: "6v6",
			SkillLevel: "beginner", MaxPlayers: 12, VenueID: &venueIDs[6], LocationName: venues[6].name,
			Lat: venues[6].lat, Lng: venues[6].lng, PricePerPlayerCents: 3000, CityID: "marrakech"},
		{OrganizerID: ids[2], Title: "Five au coucher du soleil", StartsAt: at(5, 18), DurationMinutes: 60, Format: "5v5",
			SkillLevel: "any", MaxPlayers: 10, VenueID: &venueIDs[7], LocationName: venues[7].name,
			Lat: venues[7].lat, Lng: venues[7].lng, PricePerPlayerCents: 2500, CityID: "agadir"},
	}
	var gameIDs []uuid.UUID
	for _, g := range games {
		if g.CityID == "" {
			g.CityID = city
		}
		g.Visibility = "public"
		id, err := st.CreateGame(ctx, g)
		if err != nil {
			return err
		}
		gameIDs = append(gameIDs, id)
	}
	for _, j := range []struct{ game, user int }{
		{0, 3}, {0, 4}, {0, 5}, {1, 2}, {2, 2}, {2, 3}, {3, 5},
		{4, 5}, {4, 6}, {5, 3}, {6, 3}, {6, 5}, {7, 4},
	} {
		if _, err := st.JoinGame(ctx, gameIDs[j.game], ids[j.user]); err != nil {
			return err
		}
	}

	// A few cash bookings, so the owner's dashboard has something to show. They
	// start at 19:00 or 20:00, leaving the late slots free for the browser tests.
	for _, b := range []struct{ pitch, user, days, hour int }{
		{0, 2, -2, 19}, {1, 5, -1, 20}, {3, 6, -1, 19}, {0, 3, 1, 19}, {5, 4, 2, 20}, {1, 2, 3, 19},
	} {
		p := pitches[b.pitch]
		start := at(b.days, b.hour)
		status := domain.BookingConfirmed
		if b.days < 0 {
			status = domain.BookingCompleted
		}
		if _, err := st.CreateBooking(ctx, store.NewBooking{
			PitchID: p.ID, BookerID: ids[b.user], StartsAt: start, EndsAt: start.Add(time.Duration(p.SlotMinutes) * time.Minute),
			Status: status, PaymentMethod: "cash", PriceCents: p.PricePerHourCents * p.SlotMinutes / 60,
		}); err != nil {
			return err
		}
	}

	if err := pastBookings(ctx, st, pitches, ids[2:7], at); err != nil {
		return err
	}

	group, err := st.CreateGroup(ctx, ids[2], "Les Lions de Tanger", "Le match de la semaine entre amis, depuis 2019.", &city)
	if err != nil {
		return err
	}
	for _, u := range ids[3:6] {
		if err := st.AddMember(ctx, group.ID, u); err != nil {
			return err
		}
	}
	if _, err := st.CreateSchedule(ctx, domain.Schedule{
		GroupID: group.ID, CreatedBy: ids[2], Title: "Le foot du jeudi soir", Weekday: int(time.Thursday),
		StartMinute: 21 * 60, DurationMinutes: 60, Format: "5v5", SkillLevel: "any", MaxPlayers: 10,
		VenueID: &venueIDs[0], LocationName: venues[0].name, Lat: venues[0].lat, Lng: venues[0].lng, CityID: city,
	}); err != nil {
		return err
	}

	for _, c := range [][2]int{{2, 3}, {2, 4}, {3, 6}} {
		if _, _, err := st.RequestConnection(ctx, ids[c[0]], ids[c[1]]); err != nil {
			return err
		}
		if _, _, err := st.RequestConnection(ctx, ids[c[1]], ids[c[0]]); err != nil {
			return err
		}
	}
	for _, e := range []struct {
		from, to int
		skill    string
	}{{3, 2, "shooting"}, {4, 2, "shooting"}, {2, 3, "passing"}, {6, 3, "teamwork"}, {2, 4, "goalkeeping"}} {
		if _, err := st.Endorse(ctx, ids[e.from], ids[e.to], e.skill); err != nil {
			return err
		}
	}

	log.Info("demo data loaded", "password", Password, "owner", users[1].email, "player", users[2].email, "admin", users[0].email)
	return nil
}

// pastBookings fills the last two months, a little busier in the second one, for the figures and the
// chart of the admin panel. One of them was paid online and then cancelled: its refund is still due.
func pastBookings(ctx context.Context, st *store.Store, pitches []domain.Pitch, players []uuid.UUID, at func(days, hour int) time.Time) error {
	hours := []int{10, 14, 16, 22}
	for day := -58; day <= -3; day++ {
		// 1 to 4 bookings a day, the same ones each time the demo data is loaded.
		n := 1 + (day*day+3*-day)%3
		if day > -30 && day%2 == 0 {
			n++
		}
		for i := range n {
			pitch := pitches[(-day*2+i*3)%len(pitches)]
			start := at(day, hours[i])
			made := start.Add(-26 * time.Hour)
			b, err := st.CreateBooking(ctx, store.NewBooking{
				PitchID: pitch.ID, BookerID: players[(-day+i)%len(players)], StartsAt: start,
				EndsAt: start.Add(time.Duration(pitch.SlotMinutes) * time.Minute), Status: domain.BookingCompleted,
				PaymentMethod: "cash", PriceCents: pitch.PricePerHourCents * pitch.SlotMinutes / 60,
			})
			if err != nil {
				return err
			}
			if _, err := st.Pool().Exec(ctx, `UPDATE bookings SET created_at = $2, updated_at = $2 WHERE id = $1`, b.ID, made); err != nil {
				return err
			}
		}
	}

	pitch := pitches[0]
	start := at(6, 10)
	b, err := st.CreateBooking(ctx, store.NewBooking{
		PitchID: pitch.ID, BookerID: players[1], StartsAt: start, EndsAt: start.Add(time.Hour),
		Status: domain.BookingPendingPayment, PaymentMethod: "online", PriceCents: pitch.PricePerHourCents,
	})
	if err != nil {
		return err
	}
	pay, err := st.CreatePayment(ctx, b.ID, "sandbox", "DEMO-REFUND", b.PriceCents)
	if err != nil {
		return err
	}
	if _, _, err := st.SettlePayment(ctx, pay.ID, true, "demo", nil); err != nil {
		return err
	}
	_, err = st.CancelBooking(ctx, b.ID, players[1], "Trop de blessés cette semaine")
	return err
}
