package domain

import (
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"
)

// DefaultTimezone is used for venues and schedules unless configured otherwise.
const DefaultTimezone = "Africa/Casablanca"

// MaxAdvanceBookingDays limits how far ahead a pitch can be booked.
const MaxAdvanceBookingDays = 60

// Interval is a half-open time range [Start, End).
type Interval struct {
	Start time.Time
	End   time.Time
}

// Overlaps reports whether two half-open intervals intersect.
func (a Interval) Overlaps(b Interval) bool {
	return a.Start.Before(b.End) && b.Start.Before(a.End)
}

// DayHours are opening hours for one day in minutes since local midnight.
type DayHours struct {
	Opens  int
	Closes int
}

// ParseHHMM parses "HH:MM" (00:00–24:00) into minutes since midnight.
func ParseHHMM(s string) (int, error) {
	h, m, ok := strings.Cut(s, ":")
	if !ok || len(h) != 2 || len(m) != 2 {
		return 0, fmt.Errorf("invalid time %q, expected HH:MM", s)
	}
	hh, err1 := strconv.Atoi(h)
	mm, err2 := strconv.Atoi(m)
	if err1 != nil || err2 != nil || hh < 0 || hh > 24 || mm < 0 || mm > 59 || (hh == 24 && mm != 0) {
		return 0, fmt.Errorf("invalid time %q", s)
	}
	return hh*60 + mm, nil
}

// FormatHHMM formats minutes since midnight as "HH:MM".
func FormatHHMM(minutes int) string {
	return fmt.Sprintf("%02d:%02d", minutes/60, minutes%60)
}

// ParseDate parses a civil date "YYYY-MM-DD" as local midnight in loc.
func ParseDate(s string, loc *time.Location) (time.Time, error) {
	return time.ParseInLocation(time.DateOnly, s, loc)
}

// MinutesOfDay returns minutes since local midnight of t.
func MinutesOfDay(t time.Time) int { return t.Hour()*60 + t.Minute() }

// LocalTime returns midnight of the date of day plus the given minutes, in loc.
// Using time.Date keeps it correct across DST/Ramadan clock changes.
func LocalTime(day time.Time, minutes int, loc *time.Location) time.Time {
	y, m, d := day.In(loc).Date()
	return time.Date(y, m, d, 0, minutes, 0, 0, loc)
}

// PriceCents returns the price of a booking of the given duration.
func PriceCents(pricePerHourCents, durationMinutes int) int {
	return pricePerHourCents * durationMinutes / 60
}

// Slots lists the bookable slots of a pitch on a local day.
// busy holds active bookings and closures; slots in the past are unavailable.
func Slots(day time.Time, loc *time.Location, hours *DayHours, slotMinutes, pricePerHourCents int, busy []Interval, now time.Time) []Slot {
	if hours == nil || slotMinutes <= 0 {
		return []Slot{}
	}
	slots := []Slot{}
	for m := hours.Opens; m+slotMinutes <= hours.Closes; m += slotMinutes {
		iv := Interval{Start: LocalTime(day, m, loc), End: LocalTime(day, m+slotMinutes, loc)}
		available := iv.Start.After(now)
		for _, b := range busy {
			if available && iv.Overlaps(b) {
				available = false
			}
		}
		slots = append(slots, Slot{
			StartsAt:   iv.Start.UTC(),
			EndsAt:     iv.End.UTC(),
			Available:  available,
			PriceCents: PriceCents(pricePerHourCents, slotMinutes),
		})
	}
	return slots
}

// Booking window errors, mapped to API error codes.
var (
	ErrBookingInPast        = errors.New("booking must start in the future")
	ErrBookingTooFarAhead   = errors.New("booking is too far in advance")
	ErrBookingDuration      = errors.New("duration must be 1 to 3 slots of the pitch")
	ErrBookingClosed        = errors.New("the venue is closed at that time")
	ErrBookingSlotAlignment = errors.New("booking must start on a slot boundary")
)

// CheckBookingWindow verifies a requested booking fits the pitch's schedule.
func CheckBookingWindow(start time.Time, durationMinutes, slotMinutes int, loc *time.Location, hours map[int]DayHours, now time.Time) error {
	if durationMinutes <= 0 || slotMinutes <= 0 || durationMinutes%slotMinutes != 0 || durationMinutes/slotMinutes > 3 {
		return ErrBookingDuration
	}
	if !start.After(now) {
		return ErrBookingInPast
	}
	if start.After(now.AddDate(0, 0, MaxAdvanceBookingDays)) {
		return ErrBookingTooFarAhead
	}
	local := start.In(loc)
	h, ok := hours[int(local.Weekday())]
	if !ok {
		return ErrBookingClosed
	}
	m := MinutesOfDay(local)
	if local.Second() != 0 || local.Nanosecond() != 0 {
		return ErrBookingSlotAlignment
	}
	if m < h.Opens || m+durationMinutes > h.Closes {
		return ErrBookingClosed
	}
	if (m-h.Opens)%slotMinutes != 0 {
		return ErrBookingSlotAlignment
	}
	return nil
}

// NextOccurrences lists the start times of a weekly schedule in (from, until].
func NextOccurrences(weekday, startMinute int, loc *time.Location, from, until time.Time) []time.Time {
	var out []time.Time
	day := from.In(loc)
	day = time.Date(day.Year(), day.Month(), day.Day(), 0, 0, 0, 0, loc)
	for !day.After(until) {
		if int(day.Weekday()) == weekday {
			t := LocalTime(day, startMinute, loc)
			if t.After(from) && !t.After(until) {
				out = append(out, t)
			}
		}
		day = day.AddDate(0, 0, 1)
	}
	return out
}

// CanCancelBooking reports whether the booker may still cancel (free) a booking.
// Players can cancel up to 2 hours before kickoff; owners and admins anytime before it ends.
func CanCancelBooking(status string, startsAt, now time.Time, isBooker bool) bool {
	if status != BookingConfirmed && status != BookingPendingPayment {
		return false
	}
	if isBooker {
		return now.Before(startsAt.Add(-2 * time.Hour))
	}
	return true
}
