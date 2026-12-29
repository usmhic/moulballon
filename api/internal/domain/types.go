package domain

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// City is a city where Moul Ballon operates (or will operate).
type City struct {
	ID       string  `json:"id" db:"id"`
	RegionID string  `json:"regionId" db:"region_id"`
	Name     string  `json:"name" db:"name"`
	NameFr   string  `json:"nameFr" db:"name_fr"`
	NameAr   string  `json:"nameAr" db:"name_ar"`
	Lat      float64 `json:"lat" db:"lat"`
	Lng      float64 `json:"lng" db:"lng"`
	Active   bool    `json:"active" db:"active"`
	// CountryCode is the ISO 3166-1 alpha-2 code of the city's country, from its region.
	CountryCode string `json:"countryCode" db:"country_code"`
}

// User is the private view of an account (only returned to its owner).
type User struct {
	ID              uuid.UUID `json:"id" db:"id"`
	Email           string    `json:"email" db:"email"`
	DisplayName     string    `json:"displayName" db:"display_name"`
	Role            string    `json:"role" db:"role"`
	Phone           *string   `json:"phone" db:"phone"`
	Bio             string    `json:"bio" db:"bio"`
	AvatarURL       *string   `json:"avatarUrl" db:"avatar_url"`
	CityID          *string   `json:"cityId" db:"city_id"`
	Locale          string    `json:"locale" db:"locale"`
	Positions       []string  `json:"positions" db:"positions"`
	SkillLevel      string    `json:"skillLevel" db:"skill_level"`
	ExperienceYears int       `json:"experienceYears" db:"experience_years"`
	PreferredFoot   *string   `json:"preferredFoot" db:"preferred_foot"`
	CreatedAt       time.Time `json:"createdAt" db:"created_at"`
	PasswordHash    string    `json:"-" db:"password_hash"`
	Suspended       bool      `json:"-" db:"suspended"`
}

// Player is the public view of a user.
type Player struct {
	ID              uuid.UUID `json:"id" db:"id"`
	DisplayName     string    `json:"displayName" db:"display_name"`
	AvatarURL       *string   `json:"avatarUrl" db:"avatar_url"`
	CityID          *string   `json:"cityId" db:"city_id"`
	Bio             string    `json:"bio" db:"bio"`
	Role            string    `json:"role" db:"role"`
	Positions       []string  `json:"positions" db:"positions"`
	SkillLevel      string    `json:"skillLevel" db:"skill_level"`
	ExperienceYears int       `json:"experienceYears" db:"experience_years"`
	PreferredFoot   *string   `json:"preferredFoot" db:"preferred_foot"`
	CreatedAt       time.Time `json:"createdAt" db:"created_at"`
}

// PlayerProfile is a public profile enriched with social data.
type PlayerProfile struct {
	Player
	GamesPlayed      int                  `json:"gamesPlayed" db:"games_played"`
	ConnectionsCount int                  `json:"connectionsCount" db:"connections_count"`
	Endorsements     []EndorsementSummary `json:"endorsements" db:"-"`
	Connection       *ConnectionState     `json:"connection" db:"-"`
}

// EndorsementSummary counts endorsements of one skill.
type EndorsementSummary struct {
	Skill        string `json:"skill" db:"skill"`
	Count        int    `json:"count" db:"count"`
	EndorsedByMe bool   `json:"endorsedByMe" db:"endorsed_by_me"`
}

// ConnectionState describes the viewer's relationship with a player.
type ConnectionState struct {
	ID       uuid.UUID `json:"id"`
	Status   string    `json:"status"`
	Outgoing bool      `json:"outgoing"`
}

// Connection is an entry of the viewer's connection list.
type Connection struct {
	ID        uuid.UUID `json:"id"`
	Status    string    `json:"status"`
	Outgoing  bool      `json:"outgoing"`
	CreatedAt time.Time `json:"createdAt"`
	Player    Player    `json:"player"`
}

// Venue is a stadium / football facility run by an owner.
type Venue struct {
	ID            uuid.UUID `json:"id" db:"id"`
	OwnerID       uuid.UUID `json:"ownerId" db:"owner_id"`
	Name          string    `json:"name" db:"name"`
	Description   string    `json:"description" db:"description"`
	Address       string    `json:"address" db:"address"`
	CityID        string    `json:"cityId" db:"city_id"`
	Lat           float64   `json:"lat" db:"lat"`
	Lng           float64   `json:"lng" db:"lng"`
	Phone         *string   `json:"phone" db:"phone"`
	Amenities     []string  `json:"amenities" db:"amenities"`
	Status        string    `json:"status" db:"status"`
	Timezone      string    `json:"timezone" db:"timezone"`
	CoverPhotoURL *string   `json:"coverPhotoUrl" db:"cover_photo_url"`
	MinPriceCents *int      `json:"minPriceCents" db:"min_price_cents"`
	Formats       []string  `json:"formats" db:"formats"`
	DistanceKm    *float64  `json:"distanceKm" db:"distance_km"`
	CreatedAt     time.Time `json:"createdAt" db:"created_at"`
	UpdatedAt     time.Time `json:"updatedAt" db:"updated_at"`
}

// VenueDetail is a venue with everything needed to render its page.
type VenueDetail struct {
	Venue
	OwnerName string         `json:"ownerName"`
	Pitches   []Pitch        `json:"pitches"`
	Photos    []Photo        `json:"photos"`
	Hours     []OpeningHours `json:"hours"`
}

// Pitch is a bookable field inside a venue.
type Pitch struct {
	ID                uuid.UUID `json:"id" db:"id"`
	VenueID           uuid.UUID `json:"venueId" db:"venue_id"`
	Name              string    `json:"name" db:"name"`
	Format            string    `json:"format" db:"format"`
	Surface           string    `json:"surface" db:"surface"`
	Covered           bool      `json:"covered" db:"covered"`
	Lit               bool      `json:"lit" db:"lit"`
	PricePerHourCents int       `json:"pricePerHourCents" db:"price_per_hour_cents"`
	SlotMinutes       int       `json:"slotMinutes" db:"slot_minutes"`
	Active            bool      `json:"active" db:"active"`
	CreatedAt         time.Time `json:"createdAt" db:"created_at"`
}

// Photo is a venue picture.
type Photo struct {
	ID         uuid.UUID `json:"id" db:"id"`
	VenueID    uuid.UUID `json:"venueId" db:"venue_id"`
	URL        string    `json:"url" db:"url"`
	StorageKey string    `json:"-" db:"storage_key"`
	Position   int       `json:"position" db:"position"`
	CreatedAt  time.Time `json:"createdAt" db:"created_at"`
}

// OpeningHours is one weekday of a venue's weekly schedule (local time, "HH:MM").
type OpeningHours struct {
	Weekday  int    `json:"weekday"`
	OpensAt  string `json:"opensAt"`
	ClosesAt string `json:"closesAt"`
}

// Closure blocks a pitch for a period (maintenance, phone booking, private event).
type Closure struct {
	ID        uuid.UUID `json:"id" db:"id"`
	PitchID   uuid.UUID `json:"pitchId" db:"pitch_id"`
	StartsAt  time.Time `json:"startsAt" db:"starts_at"`
	EndsAt    time.Time `json:"endsAt" db:"ends_at"`
	Reason    string    `json:"reason" db:"reason"`
	CreatedAt time.Time `json:"createdAt" db:"created_at"`
}

// Slot is one bookable time range of a pitch.
type Slot struct {
	StartsAt   time.Time `json:"startsAt"`
	EndsAt     time.Time `json:"endsAt"`
	Available  bool      `json:"available"`
	PriceCents int       `json:"priceCents"`
}

// Booking is a reservation of a pitch.
type Booking struct {
	ID            uuid.UUID  `json:"id" db:"id"`
	PitchID       uuid.UUID  `json:"pitchId" db:"pitch_id"`
	PitchName     string     `json:"pitchName" db:"pitch_name"`
	PitchFormat   string     `json:"pitchFormat" db:"pitch_format"`
	VenueID       uuid.UUID  `json:"venueId" db:"venue_id"`
	VenueName     string     `json:"venueName" db:"venue_name"`
	VenueAddress  string     `json:"venueAddress" db:"venue_address"`
	VenueOwnerID  uuid.UUID  `json:"-" db:"venue_owner_id"`
	BookerID      uuid.UUID  `json:"bookerId" db:"booker_id"`
	BookerName    string     `json:"bookerName" db:"booker_name"`
	BookerPhone   *string    `json:"bookerPhone" db:"booker_phone"`
	StartsAt      time.Time  `json:"startsAt" db:"starts_at"`
	EndsAt        time.Time  `json:"endsAt" db:"ends_at"`
	Status        string     `json:"status" db:"status"`
	PaymentMethod string     `json:"paymentMethod" db:"payment_method"`
	PriceCents    int        `json:"priceCents" db:"price_cents"`
	Currency      string     `json:"currency" db:"currency"`
	Notes         string     `json:"notes" db:"notes"`
	CancelledAt   *time.Time `json:"cancelledAt" db:"cancelled_at"`
	CancelReason  *string    `json:"cancelReason" db:"cancel_reason"`
	CreatedAt     time.Time  `json:"createdAt" db:"created_at"`
}

// Payment is an online payment attempt for a booking.
type Payment struct {
	ID          uuid.UUID `json:"id" db:"id"`
	BookingID   uuid.UUID `json:"bookingId" db:"booking_id"`
	Provider    string    `json:"provider" db:"provider"`
	OrderID     string    `json:"orderId" db:"order_id"`
	AmountCents int       `json:"amountCents" db:"amount_cents"`
	Currency    string    `json:"currency" db:"currency"`
	Status      string    `json:"status" db:"status"`
	CreatedAt   time.Time `json:"createdAt" db:"created_at"`
}

// Game is a pick-up football match players can join.
type Game struct {
	ID                  uuid.UUID  `json:"id" db:"id"`
	OrganizerID         uuid.UUID  `json:"organizerId" db:"organizer_id"`
	OrganizerName       string     `json:"organizerName" db:"organizer_name"`
	OrganizerAvatarURL  *string    `json:"organizerAvatarUrl" db:"organizer_avatar_url"`
	Title               string     `json:"title" db:"title"`
	Description         string     `json:"description" db:"description"`
	StartsAt            time.Time  `json:"startsAt" db:"starts_at"`
	DurationMinutes     int        `json:"durationMinutes" db:"duration_minutes"`
	Format              string     `json:"format" db:"format"`
	SkillLevel          string     `json:"skillLevel" db:"skill_level"`
	MaxPlayers          int        `json:"maxPlayers" db:"max_players"`
	PlayersCount        int        `json:"playersCount" db:"players_count"`
	WaitlistCount       int        `json:"waitlistCount" db:"waitlist_count"`
	CityID              string     `json:"cityId" db:"city_id"`
	VenueID             *uuid.UUID `json:"venueId" db:"venue_id"`
	VenueName           *string    `json:"venueName" db:"venue_name"`
	BookingID           *uuid.UUID `json:"bookingId" db:"booking_id"`
	LocationName        string     `json:"locationName" db:"location_name"`
	Lat                 float64    `json:"lat" db:"lat"`
	Lng                 float64    `json:"lng" db:"lng"`
	Visibility          string     `json:"visibility" db:"visibility"`
	GroupID             *uuid.UUID `json:"groupId" db:"group_id"`
	GroupName           *string    `json:"groupName" db:"group_name"`
	PricePerPlayerCents int        `json:"pricePerPlayerCents" db:"price_per_player_cents"`
	Status              string     `json:"status" db:"status"`
	MyStatus            *string    `json:"myStatus" db:"my_status"`
	DistanceKm          *float64   `json:"distanceKm" db:"distance_km"`
	CreatedAt           time.Time  `json:"createdAt" db:"created_at"`
}

// GameDetail is a game with its participant list.
type GameDetail struct {
	Game
	Participants []Participant `json:"participants"`
}

// Participant is a player attached to a game.
type Participant struct {
	UserID      uuid.UUID `json:"userId" db:"user_id"`
	DisplayName string    `json:"displayName" db:"display_name"`
	AvatarURL   *string   `json:"avatarUrl" db:"avatar_url"`
	SkillLevel  string    `json:"skillLevel" db:"skill_level"`
	Positions   []string  `json:"positions" db:"positions"`
	Status      string    `json:"status" db:"status"`
	CreatedAt   time.Time `json:"createdAt" db:"created_at"`
}

// Group is a private football community.
type Group struct {
	ID           uuid.UUID `json:"id" db:"id"`
	Name         string    `json:"name" db:"name"`
	Description  string    `json:"description" db:"description"`
	OwnerID      uuid.UUID `json:"ownerId" db:"owner_id"`
	CityID       *string   `json:"cityId" db:"city_id"`
	InviteCode   *string   `json:"inviteCode,omitempty" db:"invite_code"`
	MembersCount int       `json:"membersCount" db:"members_count"`
	MyRole       *string   `json:"myRole" db:"my_role"`
	CreatedAt    time.Time `json:"createdAt" db:"created_at"`
}

// GroupMember is a member of a group.
type GroupMember struct {
	UserID      uuid.UUID `json:"userId" db:"user_id"`
	DisplayName string    `json:"displayName" db:"display_name"`
	AvatarURL   *string   `json:"avatarUrl" db:"avatar_url"`
	SkillLevel  string    `json:"skillLevel" db:"skill_level"`
	Positions   []string  `json:"positions" db:"positions"`
	Role        string    `json:"role" db:"role"`
	JoinedAt    time.Time `json:"joinedAt" db:"joined_at"`
}

// GroupInvitation invites a user into a group.
type GroupInvitation struct {
	ID          uuid.UUID `json:"id" db:"id"`
	GroupID     uuid.UUID `json:"groupId" db:"group_id"`
	GroupName   string    `json:"groupName" db:"group_name"`
	InviterID   uuid.UUID `json:"inviterId" db:"inviter_id"`
	InviterName string    `json:"inviterName" db:"inviter_name"`
	InviteeID   uuid.UUID `json:"inviteeId" db:"invitee_id"`
	InviteeName string    `json:"inviteeName" db:"invitee_name"`
	Status      string    `json:"status" db:"status"`
	CreatedAt   time.Time `json:"createdAt" db:"created_at"`
}

// Schedule is a recurring weekly game of a group.
type Schedule struct {
	ID              uuid.UUID  `json:"id" db:"id"`
	GroupID         uuid.UUID  `json:"groupId" db:"group_id"`
	CreatedBy       uuid.UUID  `json:"createdBy" db:"created_by"`
	Title           string     `json:"title" db:"title"`
	Weekday         int        `json:"weekday" db:"weekday"`
	StartMinute     int        `json:"-" db:"start_minute"`
	StartTime       string     `json:"startTime" db:"-"`
	DurationMinutes int        `json:"durationMinutes" db:"duration_minutes"`
	Format          string     `json:"format" db:"format"`
	SkillLevel      string     `json:"skillLevel" db:"skill_level"`
	MaxPlayers      int        `json:"maxPlayers" db:"max_players"`
	VenueID         *uuid.UUID `json:"venueId" db:"venue_id"`
	LocationName    string     `json:"locationName" db:"location_name"`
	Lat             float64    `json:"lat" db:"lat"`
	Lng             float64    `json:"lng" db:"lng"`
	CityID          string     `json:"cityId" db:"city_id"`
	Timezone        string     `json:"timezone" db:"timezone"`
	Active          bool       `json:"active" db:"active"`
	CreatedAt       time.Time  `json:"createdAt" db:"created_at"`
}

// Notification is an in-app notification.
type Notification struct {
	ID        uuid.UUID       `json:"id" db:"id"`
	Kind      string          `json:"kind" db:"kind"`
	Data      json.RawMessage `json:"data" db:"data"`
	ReadAt    *time.Time      `json:"readAt" db:"read_at"`
	CreatedAt time.Time       `json:"createdAt" db:"created_at"`
}

// OwnerSummary powers the owner dashboard.
type OwnerSummary struct {
	Venues               int `json:"venues"`
	Pitches              int `json:"pitches"`
	UpcomingBookings     int `json:"upcomingBookings"`
	BookingsThisMonth    int `json:"bookingsThisMonth"`
	RevenueThisMonthCent int `json:"revenueThisMonthCents"`
}

// Page is a paginated list.
type Page[T any] struct {
	Items      []T  `json:"items"`
	NextOffset *int `json:"nextOffset"`
}

// NewPage builds a page from limit+1 fetched rows.
func NewPage[T any](rows []T, limit, offset int) Page[T] {
	p := Page[T]{Items: rows}
	if p.Items == nil {
		p.Items = []T{}
	}
	if len(p.Items) > limit {
		p.Items = p.Items[:limit]
		next := offset + limit
		p.NextOffset = &next
	}
	return p
}
