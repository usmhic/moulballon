package domain

import (
	"time"

	"github.com/google/uuid"
)

// What an admin can do, as it is written in the log. Clients localise it.
const (
	ActionUserSuspended    = "user.suspended"
	ActionUserRestored     = "user.restored"
	ActionUserRole         = "user.role"
	ActionVenueStatus      = "venue.status"
	ActionVenueEdited      = "venue.edited"
	ActionBookingCancelled = "booking.cancelled"
	ActionBookingRefunded  = "booking.refunded"
	ActionGameCancelled    = "game.cancelled"
	ActionGameEdited       = "game.edited"
	ActionGroupDeleted     = "group.deleted"
	ActionCityOpened       = "city.opened"
	ActionCityClosed       = "city.closed"
)

// AdminAction is one line of the log.
type AdminAction struct {
	ID         uuid.UUID `json:"id" db:"id"`
	AdminName  string    `json:"adminName" db:"admin_name"`
	Action     string    `json:"action" db:"action"`
	TargetID   string    `json:"targetId" db:"target_id"`
	TargetName string    `json:"targetName" db:"target_name"`
	Detail     string    `json:"detail" db:"detail"`
	CreatedAt  time.Time `json:"createdAt" db:"created_at"`
}

// AdminUser is an account as admins see it.
type AdminUser struct {
	ID              uuid.UUID  `json:"id" db:"id"`
	Email           string     `json:"email" db:"email"`
	DisplayName     string     `json:"displayName" db:"display_name"`
	Role            string     `json:"role" db:"role"`
	Phone           *string    `json:"phone" db:"phone"`
	CityID          *string    `json:"cityId" db:"city_id"`
	Venues          int        `json:"venues" db:"venues"`
	Bookings        int        `json:"bookings" db:"bookings"`
	Games           int        `json:"games" db:"games"`
	SuspendedAt     *time.Time `json:"suspendedAt" db:"suspended_at"`
	SuspendedReason *string    `json:"suspendedReason" db:"suspended_reason"`
	LastActiveAt    *time.Time `json:"lastActiveAt" db:"last_active_at"`
	CreatedAt       time.Time  `json:"createdAt" db:"created_at"`
}

// AdminVenue is a venue with its owner and how busy it is.
type AdminVenue struct {
	Venue
	OwnerName        string `json:"ownerName" db:"owner_name"`
	OwnerEmail       string `json:"ownerEmail" db:"owner_email"`
	Pitches          int    `json:"pitches" db:"pitches"`
	UpcomingBookings int    `json:"upcomingBookings" db:"upcoming_bookings"`
}

// AdminBooking is a booking with both sides, and whether money has to go back.
type AdminBooking struct {
	Booking
	BookerEmail string `json:"bookerEmail" db:"booker_email"`
	OwnerName   string `json:"ownerName" db:"owner_name"`
	RefundDue   bool   `json:"refundDue" db:"refund_due"`
}

// AdminGroup is a private community, without its invitation code.
type AdminGroup struct {
	ID           uuid.UUID `json:"id" db:"id"`
	Name         string    `json:"name" db:"name"`
	Description  string    `json:"description" db:"description"`
	CityID       *string   `json:"cityId" db:"city_id"`
	OwnerName    string    `json:"ownerName" db:"owner_name"`
	MembersCount int       `json:"membersCount" db:"members_count"`
	CreatedAt    time.Time `json:"createdAt" db:"created_at"`
}

// AdminCity is a city with what happens in it.
type AdminCity struct {
	City
	RegionName string `json:"regionName" db:"region_name"`
	Venues     int    `json:"venues" db:"venues"`
	Players    int    `json:"players" db:"players"`
}

// AdminStats are platform-wide counters.
type AdminStats struct {
	Users    int `json:"users"`
	Owners   int `json:"owners"`
	Venues   int `json:"venues"`
	Games    int `json:"games"`
	Bookings int `json:"bookings"`
	Groups   int `json:"groups"`
}

// AdminPeriod sums up thirty days.
type AdminPeriod struct {
	Bookings   int `json:"bookings"`
	ValueCents int `json:"valueCents"`
	Games      int `json:"games"`
	Users      int `json:"users"`
}

// AdminDay is one column of the chart.
type AdminDay struct {
	Day        string `json:"day" db:"day"` // YYYY-MM-DD, in Morocco
	Bookings   int    `json:"bookings" db:"bookings"`
	ValueCents int    `json:"valueCents" db:"value_cents"`
}

// AdminOverview is the first page of the admin panel.
type AdminOverview struct {
	RefundsDue     int         `json:"refundsDue"` // paid online, then cancelled
	NewVenues      int         `json:"newVenues"`  // put online by their owner in the last seven days
	LastThirtyDays AdminPeriod `json:"lastThirtyDays"`
	ThirtyBefore   AdminPeriod `json:"thirtyBefore"`
	Days           []AdminDay  `json:"days"`
	Totals         AdminStats  `json:"totals"`
}
