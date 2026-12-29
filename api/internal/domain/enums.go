// Package domain holds Moul Ballon's core types and pure business rules.
// Nothing here touches the network or the database, so it is fully unit-tested.
package domain

import "slices"

// Roles.
const (
	RolePlayer = "player"
	RoleOwner  = "owner"
	RoleAdmin  = "admin"
)

// Enumerations shared by the API and its clients (see GET /v1/meta).
var (
	Roles            = []string{RolePlayer, RoleOwner, RoleAdmin}
	Positions        = []string{"goalkeeper", "defender", "midfielder", "forward"}
	SkillLevels      = []string{"beginner", "intermediate", "advanced", "competitive"}
	GameSkillLevels  = append([]string{"any"}, SkillLevels...)
	Feet             = []string{"left", "right", "both"}
	Formats          = []string{"5v5", "6v6", "7v7", "8v8", "11v11"}
	Surfaces         = []string{"artificial_turf", "natural_grass", "indoor", "futsal_court"}
	Amenities        = []string{"parking", "showers", "changing_rooms", "lighting", "cafe", "wifi", "equipment_rental", "first_aid", "prayer_room"}
	EndorsementSkill = []string{"passing", "shooting", "dribbling", "defending", "goalkeeping", "speed", "teamwork", "fair_play"}
	SlotLengths      = []int{60, 90, 120}
	Locales          = []string{"en", "fr", "ar", "es"}
	GameVisibilities = []string{"public", "group", "private"}
	GameStatuses     = []string{"open", "cancelled", "completed"}
	PaymentMethods   = []string{"cash", "online"}
	VenueStatuses    = []string{"draft", "published", "suspended"}
	DevicePlatforms  = []string{"ios", "android", "web"}
)

// Booking statuses.
const (
	BookingPendingPayment = "pending_payment"
	BookingConfirmed      = "confirmed"
	BookingCancelled      = "cancelled"
	BookingCompleted      = "completed"
	BookingNoShow         = "no_show"
	BookingExpired        = "expired"
)

// Game participant statuses.
const (
	ParticipantJoined     = "joined"
	ParticipantWaitlisted = "waitlisted"
	ParticipantInvited    = "invited"
)

// Group member roles.
const (
	GroupRoleOwner  = "owner"
	GroupRoleAdmin  = "admin"
	GroupRoleMember = "member"
)

// Notification kinds. Clients localise these using the attached data.
const (
	NotifyBookingCreated     = "booking.created"      // to venue owner
	NotifyBookingConfirmed   = "booking.confirmed"    // to booker
	NotifyBookingCancelled   = "booking.cancelled"    // to the other party
	NotifyGameJoined         = "game.joined"          // to organizer
	NotifyGameLeft           = "game.left"            // to organizer
	NotifyGameInvite         = "game.invited"         // to invitee
	NotifyGamePromoted       = "game.promoted"        // waitlist -> joined
	NotifyGameCancelled      = "game.cancelled"       // to participants
	NotifyGameReminder       = "game.reminder"        // to participants
	NotifyGroupInvite        = "group.invited"        // to invitee
	NotifyGroupJoined        = "group.joined"         // to group admins
	NotifyGroupGameScheduled = "group.game_scheduled" // to members
	NotifyConnectionRequest  = "connection.requested" // to addressee
	NotifyConnectionAccepted = "connection.accepted"  // to requester
	NotifyEndorsement        = "endorsement.received" // to endorsee
)

// FormatPlayers returns the total number of players for a format (both teams).
func FormatPlayers(format string) int {
	switch format {
	case "5v5":
		return 10
	case "6v6":
		return 12
	case "7v7":
		return 14
	case "8v8":
		return 16
	case "11v11":
		return 22
	}
	return 0
}

// In reports whether v is one of allowed.
func In[T comparable](v T, allowed []T) bool { return slices.Contains(allowed, v) }

// AllIn reports whether every value of vs is one of allowed.
func AllIn[T comparable](vs []T, allowed []T) bool {
	for _, v := range vs {
		if !slices.Contains(allowed, v) {
			return false
		}
	}
	return true
}
