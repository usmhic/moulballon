// Package seed loads demo data for local development: a venue owner with
// three venues in Tangier, a handful of players, public games and a group.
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
	email, name, role, skill string
	positions                []string
}

var users = []demoUser{
	{"admin@moulballon.test", "Admin Moul Ballon", domain.RoleAdmin, "intermediate", nil},
	{"owner@moulballon.test", "Karim Benali", domain.RoleOwner, "advanced", []string{"defender"}},
	{"yassine@moulballon.test", "Yassine El Amrani", domain.RolePlayer, "advanced", []string{"forward"}},
	{"salma@moulballon.test", "Salma Idrissi", domain.RolePlayer, "competitive", []string{"midfielder"}},
	{"amine@moulballon.test", "Amine Tazi", domain.RolePlayer, "intermediate", []string{"goalkeeper"}},
	{"hamza@moulballon.test", "Hamza Ouazzani", domain.RolePlayer, "beginner", []string{"defender", "midfielder"}},
	{"nora@moulballon.test", "Nora Alaoui", domain.RolePlayer, "intermediate", []string{"forward", "midfielder"}},
}

type demoVenue struct {
	name, address, description string
	lat, lng                   float64
	amenities                  []string
	pitches                    []store.PitchInput
}

var venues = []demoVenue{
	{"Corniche Five Arena", "Avenue Mohammed VI, Malabata, Tanger",
		"Trois terrains synthétiques éclairés face à la baie, avec vestiaires, douches et un café pour l'après-match.",
		35.7766, -5.7765,
		[]string{"parking", "showers", "changing_rooms", "lighting", "cafe"},
		[]store.PitchInput{
			{Name: "Terrain A", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 30000, SlotMinutes: 60},
			{Name: "Terrain B", Format: "5v5", Surface: "artificial_turf", Lit: true, PricePerHourCents: 30000, SlotMinutes: 60},
			{Name: "Grand terrain", Format: "7v7", Surface: "artificial_turf", Lit: true, PricePerHourCents: 50000, SlotMinutes: 90},
		}},
	{"Boukhalef Sport Park", "Route de l'aéroport, Boukhalef, Tanger",
		"Un terrain à 6 et un grand terrain en gazon naturel pour les matchs à 11. Location de ballons et de chasubles sur place.",
		35.7345, -5.8930,
		[]string{"parking", "lighting", "equipment_rental", "prayer_room"},
		[]store.PitchInput{
			{Name: "Pitch 1", Format: "6v6", Surface: "artificial_turf", Lit: true, PricePerHourCents: 35000, SlotMinutes: 60},
			{Name: "Stadium", Format: "11v11", Surface: "natural_grass", Lit: true, PricePerHourCents: 120000, SlotMinutes: 90},
		}},
	{"Mesnana Indoor Futsal", "Quartier Mesnana, Tanger",
		"Salle de futsal couverte, idéale les jours de pluie. Wi-Fi et trousse de secours sur place.",
		35.7560, -5.8560,
		[]string{"changing_rooms", "showers", "wifi", "first_aid"},
		[]store.PitchInput{
			{Name: "Salle 1", Format: "5v5", Surface: "futsal_court", Covered: true, Lit: true, PricePerHourCents: 40000, SlotMinutes: 60},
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
	city := "tangier"
	ids := make([]uuid.UUID, len(users))
	for i, u := range users {
		created, err := st.CreateUser(ctx, store.NewUser{
			Email: u.email, PasswordHash: hash, DisplayName: u.name, Role: u.role, CityID: &city, Locale: "fr",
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
			Name: v.name, Address: v.address, CityID: city, Lat: v.lat, Lng: v.lng, Amenities: v.amenities,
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
	}
	var gameIDs []uuid.UUID
	for _, g := range games {
		g.CityID, g.Visibility = city, "public"
		id, err := st.CreateGame(ctx, g)
		if err != nil {
			return err
		}
		gameIDs = append(gameIDs, id)
	}
	for _, j := range []struct{ game, user int }{{0, 3}, {0, 4}, {0, 5}, {1, 2}, {2, 2}, {2, 3}, {3, 5}} {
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
