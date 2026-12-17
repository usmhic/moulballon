package domain

import (
	"errors"
	"testing"
	"time"
)

func mustLoc(t *testing.T) *time.Location {
	t.Helper()
	loc, err := time.LoadLocation(DefaultTimezone)
	if err != nil {
		t.Fatal(err)
	}
	return loc
}

func TestParseFormatHHMM(t *testing.T) {
	cases := map[string]int{"00:00": 0, "09:30": 570, "23:59": 1439, "24:00": 1440}
	for in, want := range cases {
		got, err := ParseHHMM(in)
		if err != nil || got != want {
			t.Fatalf("ParseHHMM(%q) = %d, %v; want %d", in, got, err, want)
		}
		if FormatHHMM(want) != in {
			t.Fatalf("FormatHHMM(%d) = %q", want, FormatHHMM(want))
		}
	}
	for _, bad := range []string{"", "9:30", "24:01", "25:00", "aa:bb", "12:60"} {
		if _, err := ParseHHMM(bad); err == nil {
			t.Fatalf("ParseHHMM(%q) should fail", bad)
		}
	}
}

func TestSlots(t *testing.T) {
	loc := mustLoc(t)
	day := time.Date(2030, 6, 10, 0, 0, 0, 0, loc)
	now := time.Date(2030, 6, 10, 18, 30, 0, 0, loc)
	busy := []Interval{{Start: time.Date(2030, 6, 10, 20, 0, 0, 0, loc), End: time.Date(2030, 6, 10, 21, 0, 0, 0, loc)}}
	slots := Slots(day, loc, &DayHours{Opens: 17 * 60, Closes: 23 * 60}, 60, 30000, busy, now)
	if len(slots) != 6 {
		t.Fatalf("want 6 slots, got %d", len(slots))
	}
	want := []bool{false, false, true, false, true, true} // 17,18 past; 19 free; 20 busy; 21,22 free
	for i, s := range slots {
		if s.Available != want[i] {
			t.Errorf("slot %d (%s) available=%v want %v", i, s.StartsAt.In(loc).Format("15:04"), s.Available, want[i])
		}
		if s.PriceCents != 30000 {
			t.Errorf("slot price = %d", s.PriceCents)
		}
	}
	if got := Slots(day, loc, nil, 60, 100, nil, now); len(got) != 0 {
		t.Fatal("closed day must have no slots")
	}
	ninety := Slots(day, loc, &DayHours{Opens: 600, Closes: 900}, 90, 20000, nil, now)
	if len(ninety) != 3 || ninety[0].PriceCents != 30000 {
		t.Fatalf("90-minute slots wrong: %+v", ninety)
	}
}

func TestCheckBookingWindow(t *testing.T) {
	loc := mustLoc(t)
	now := time.Date(2030, 6, 10, 12, 0, 0, 0, loc) // Monday
	hours := map[int]DayHours{1: {Opens: 9 * 60, Closes: 23 * 60}}
	at := func(h, m int) time.Time { return time.Date(2030, 6, 10, h, m, 0, 0, loc) }

	cases := []struct {
		name  string
		start time.Time
		dur   int
		want  error
	}{
		{"ok", at(18, 0), 60, nil},
		{"ok two slots", at(21, 0), 120, nil},
		{"past", at(11, 0), 60, ErrBookingInPast},
		{"misaligned", at(18, 30), 60, ErrBookingSlotAlignment},
		{"after close", at(22, 0), 120, ErrBookingClosed},
		{"bad duration", at(18, 0), 45, ErrBookingDuration},
		{"too long", at(15, 0), 240, ErrBookingDuration},
		{"closed day", at(18, 0).AddDate(0, 0, 1), 60, ErrBookingClosed},
		{"too far", at(18, 0).AddDate(0, 0, 63), 60, ErrBookingTooFarAhead},
	}
	for _, c := range cases {
		if err := CheckBookingWindow(c.start, c.dur, 60, loc, hours, now); !errors.Is(err, c.want) {
			t.Errorf("%s: got %v want %v", c.name, err, c.want)
		}
	}
}

func TestNextOccurrences(t *testing.T) {
	loc := mustLoc(t)
	from := time.Date(2030, 6, 10, 12, 0, 0, 0, loc) // Monday noon
	got := NextOccurrences(1, 20*60, loc, from, from.AddDate(0, 0, 14))
	if len(got) != 2 {
		t.Fatalf("want 2 Monday occurrences, got %d: %v", len(got), got)
	}
	if got[0].In(loc).Hour() != 20 || got[0].Day() != 10 {
		t.Fatalf("first occurrence wrong: %v", got[0])
	}
	// Starting after today's slot skips today.
	got = NextOccurrences(1, 10*60, loc, from, from.AddDate(0, 0, 7))
	if len(got) != 1 || got[0].In(loc).Day() != 17 {
		t.Fatalf("expected next week only, got %v", got)
	}
}

func TestCanCancelBooking(t *testing.T) {
	now := time.Now()
	if !CanCancelBooking(BookingConfirmed, now.Add(3*time.Hour), now, true) {
		t.Error("booker can cancel 3h before")
	}
	if CanCancelBooking(BookingConfirmed, now.Add(time.Hour), now, true) {
		t.Error("booker cannot cancel 1h before")
	}
	if !CanCancelBooking(BookingConfirmed, now.Add(time.Hour), now, false) {
		t.Error("owner can cancel 1h before")
	}
	if CanCancelBooking(BookingCancelled, now.Add(5*time.Hour), now, true) {
		t.Error("cannot cancel twice")
	}
}

func TestValidators(t *testing.T) {
	if !ValidEmail("player@moulballon.ma") || ValidEmail("nope") || ValidEmail("A <a@b.c>") {
		t.Error("ValidEmail")
	}
	if !ValidPhone("+212 612345678") || !ValidPhone("0612345678") || ValidPhone("abc") {
		t.Error("ValidPhone")
	}
	if ValidLatLng(0, 0) || !ValidLatLng(35.76, -5.83) || ValidLatLng(91, 0) {
		t.Error("ValidLatLng")
	}
	if !LenBetween("  Ab ", 2, 3) || LenBetween("طنجة", 5, 9) {
		t.Error("LenBetween counts runes after trimming")
	}
	p := Problems{}
	p.Check(false, "name", MsgRequired)
	p.Check(false, "name", MsgTooLong)
	if p["name"] != MsgRequired || p.OK() {
		t.Error("Problems keeps first message")
	}
}

func TestPageAndFormats(t *testing.T) {
	p := NewPage([]int{1, 2, 3}, 2, 10)
	if len(p.Items) != 2 || p.NextOffset == nil || *p.NextOffset != 12 {
		t.Fatalf("page wrong: %+v", p)
	}
	if q := NewPage[int](nil, 2, 0); q.Items == nil || q.NextOffset != nil {
		t.Fatal("empty page must have non-nil items")
	}
	if FormatPlayers("5v5") != 10 || FormatPlayers("11v11") != 22 || FormatPlayers("x") != 0 {
		t.Fatal("FormatPlayers")
	}
	if !AllIn([]string{"forward"}, Positions) || AllIn([]string{"striker"}, Positions) {
		t.Fatal("AllIn")
	}
}
