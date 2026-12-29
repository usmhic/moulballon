package api

import (
	"context"
	"net/url"
	"strings"
	"testing"
)

// find returns the item of a list whose field has this value.
func (r resp) find(field, value string) map[string]any {
	for _, it := range r.items() {
		if m, _ := it.(map[string]any); m != nil && m[field] == value {
			return m
		}
	}
	return nil
}

func TestAdminSuspendsAndRestoresAnAccount(t *testing.T) {
	h := newHarness(t)
	admin := h.makeAdmin(h.register("player"))
	owner := h.register("owner")
	venueID, pitchID := h.venueWithPitch(owner)
	player := h.register("player")
	path := "/v1/admin/users/" + owner.ID

	h.expect(h.do("PATCH", path, player.Token, map[string]any{"suspended": true}), 403)
	h.expect(h.do("PATCH", "/v1/admin/users/"+admin.ID, admin.Token, map[string]any{"suspended": true}), 409)
	u := h.expect(h.do("PATCH", path, admin.Token, map[string]any{"suspended": true, "reason": "Fake pitch"}), 200)
	if u.str("suspendedReason") != "Fake pitch" || u.get("suspendedAt") == nil {
		t.Fatalf("not suspended: %s", u.Raw)
	}
	if m := h.mail.last(); m.To != owner.Email || !strings.Contains(m.Text, "Fake pitch") {
		t.Errorf("the owner was not told why: %+v", m)
	}

	// At once: the token that was still valid, the session, and signing in again.
	if r := h.expect(h.do("GET", "/v1/me", owner.Token, nil), 401); r.str("error", "code") != "account_suspended" {
		t.Errorf("unexpected error: %s", r.Raw)
	}
	h.expect(h.do("POST", "/v1/auth/refresh", "", map[string]any{"refreshToken": owner.Refresh}), 401)
	h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": owner.Email, "password": "correct horse"}), 403)
	h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": owner.Email, "password": "not this one"}), 401)

	// What they published is hidden, and cannot be booked.
	h.expect(h.do("GET", "/v1/venues/"+venueID, player.Token, nil), 404)
	h.expect(h.do("GET", "/v1/players/"+owner.ID, player.Token, nil), 404)
	booking := map[string]any{"pitchId": pitchID, "startsAt": slot(2, 10), "durationMinutes": 60, "paymentMethod": "cash"}
	if r := h.do("POST", "/v1/bookings", player.Token, booking); r.Status < 400 {
		t.Errorf("booked at a suspended owner's venue: %s", r.Raw)
	}

	u = h.expect(h.do("PATCH", path, admin.Token, map[string]any{"suspended": false}), 200)
	if u.get("suspendedAt") != nil {
		t.Fatalf("not restored: %s", u.Raw)
	}
	h.expect(h.do("GET", "/v1/venues/"+venueID, player.Token, nil), 200)
	h.expect(h.do("POST", "/v1/auth/login", "", map[string]any{"email": owner.Email, "password": "correct horse"}), 200)

	log := h.expect(h.do("GET", "/v1/admin/activity?limit=2", admin.Token, nil), 200)
	if first := log.items()[0].(map[string]any); first["action"] != "user.restored" || first["targetName"] != owner.Email {
		t.Errorf("unexpected log: %s", log.Raw)
	}
	if log.find("action", "user.suspended")["detail"] != "Fake pitch" {
		t.Errorf("the log lacks the reason: %s", log.Raw)
	}
}

func TestAdminChangesRolesAtOnce(t *testing.T) {
	h := newHarness(t)
	admin := h.makeAdmin(h.register("player"))
	other := h.register("player")
	owner := h.register("owner")
	h.venueWithPitch(owner)

	h.expect(h.do("GET", "/v1/admin/overview", other.Token, nil), 403)
	h.expect(h.do("PATCH", "/v1/admin/users/"+other.ID, admin.Token, map[string]any{"role": "admin"}), 200)
	h.expect(h.do("GET", "/v1/admin/overview", other.Token, nil), 200)
	h.expect(h.do("PATCH", "/v1/admin/users/"+other.ID, admin.Token, map[string]any{"role": "player"}), 200)
	h.expect(h.do("GET", "/v1/admin/overview", other.Token, nil), 403)
	h.expect(h.do("PATCH", "/v1/admin/users/"+other.ID, admin.Token, map[string]any{"role": "king"}), 422)
	h.expect(h.do("PATCH", "/v1/admin/users/"+owner.ID, admin.Token, map[string]any{"role": "player"}), 409)

	found := h.expect(h.do("GET", "/v1/admin/users?role=owner&suspended=false&q="+url.QueryEscape(owner.Email), admin.Token, nil), 200)
	if len(found.items()) != 1 || found.find("email", owner.Email)["venues"] != 1.0 {
		t.Errorf("the owner should be the only result: %s", found.Raw)
	}
	h.expect(h.do("GET", "/v1/admin/users?role=king", admin.Token, nil), 400)
}

func TestAdminFollowsBookingsGamesAndGroups(t *testing.T) {
	h := newHarness(t)
	admin := h.makeAdmin(h.register("player"))
	owner := h.register("owner")
	player := h.register("player")
	_, pitchID := h.venueWithPitch(owner)

	// Paid online, then cancelled: the money has to go back.
	b := h.expect(h.do("POST", "/v1/bookings", player.Token, map[string]any{
		"pitchId": pitchID, "startsAt": slot(3, 12), "durationMinutes": 60, "paymentMethod": "online",
	}), 201)
	id := b.str("id")
	if _, err := testPool.Exec(context.Background(), `INSERT INTO payments (booking_id, provider, order_id, amount_cents, status)
		VALUES ($1, 'sandbox', $2, 30000, 'succeeded')`, id, "admin-test-"+id); err != nil {
		t.Fatal(err)
	}
	h.expect(h.do("POST", "/v1/admin/bookings/"+id+"/refunded", admin.Token, nil), 404)
	h.expect(h.do("POST", "/v1/bookings/"+id+"/cancel", admin.Token, map[string]any{"reason": "Flooded pitch"}), 200)
	for _, who := range []account{owner, player} {
		if !contains(h.notificationKinds(who), "booking.cancelled") {
			t.Errorf("%s should know the booking was cancelled", who.Email)
		}
	}
	search := "/v1/admin/bookings?refundDue=true&q=" + url.QueryEscape(player.Email)
	due := h.expect(h.do("GET", search, admin.Token, nil), 200)
	if row := due.find("id", id); row == nil || row["refundDue"] != true || row["ownerName"] != "Test owner" {
		t.Fatalf("the refund should be due: %s", due.Raw)
	}
	before := h.expect(h.do("GET", "/v1/admin/overview", admin.Token, nil), 200)
	h.expect(h.do("POST", "/v1/admin/bookings/"+id+"/refunded", admin.Token, nil), 204)
	h.expect(h.do("POST", "/v1/admin/bookings/"+id+"/refunded", admin.Token, nil), 404)
	after := h.expect(h.do("GET", "/v1/admin/overview", admin.Token, nil), 200)
	if after.get("refundsDue").(float64) != before.get("refundsDue").(float64)-1 {
		t.Errorf("the refund is still due: %s", after.Raw)
	}
	if days := after.get("days").([]any); len(days) != 30 {
		t.Errorf("expected 30 days, got %d", len(days))
	}

	g := h.expect(h.do("POST", "/v1/games", player.Token, map[string]any{
		"title": "Game to stop", "startsAt": slot(2, 20), "durationMinutes": 60, "format": "5v5", "cityId": "tangier",
		"locationName": "Plage", "lat": 35.78, "lng": -5.80, "visibility": "private", "maxPlayers": 10,
	}), 201)
	games := h.expect(h.do("GET", "/v1/admin/games?status=open&q=Game+to+stop", admin.Token, nil), 200)
	if games.find("id", g.str("id")) == nil {
		t.Fatalf("private games should be listed too: %s", games.Raw)
	}
	h.expect(h.do("POST", "/v1/games/"+g.str("id")+"/cancel", admin.Token, nil), 204)

	group := h.expect(h.do("POST", "/v1/groups", player.Token, map[string]any{"name": "Group to remove"}), 201)
	groups := h.expect(h.do("GET", "/v1/admin/groups?q=Group+to+remove", admin.Token, nil), 200)
	if row := groups.find("id", group.str("id")); row == nil || row["inviteCode"] != nil {
		t.Fatalf("expected the group without its invitation code: %s", groups.Raw)
	}
	h.expect(h.do("DELETE", "/v1/admin/groups/"+group.str("id"), admin.Token, nil), 204)
	h.expect(h.do("GET", "/v1/groups/"+group.str("id"), player.Token, nil), 404)

	log := h.expect(h.do("GET", "/v1/admin/activity", admin.Token, nil), 200)
	for action, name := range map[string]string{
		"booking.cancelled": "Test player, Test Arena", "booking.refunded": "Test player, Test Arena",
		"game.cancelled": "Game to stop", "group.deleted": "Group to remove",
	} {
		if row := log.find("action", action); row == nil || row["targetName"] != name {
			t.Errorf("the log lacks %s of %s: %s", action, name, log.Raw)
		}
	}
}

func TestAdminKeepsVenuesAndCities(t *testing.T) {
	h := newHarness(t)
	admin := h.makeAdmin(h.register("player"))
	owner := h.register("owner")
	venueID, _ := h.venueWithPitch(owner)
	draft := h.expect(h.do("POST", "/v1/venues", owner.Token, map[string]any{
		"name": "Draft Arena", "address": "2 Rue du Test, Tanger", "cityId": "tangier", "lat": 35.77, "lng": -5.80,
	}), 201)
	h.expect(h.do("PATCH", "/v1/admin/venues/"+draft.str("id"), admin.Token, map[string]any{"status": "published"}), 422)

	h.expect(h.do("PATCH", "/v1/admin/venues/"+venueID, admin.Token, map[string]any{"status": "suspended"}), 200)
	list := h.expect(h.do("GET", "/v1/admin/venues?status=suspended&q="+url.QueryEscape(owner.Email), admin.Token, nil), 200)
	if row := list.find("id", venueID); row == nil || row["pitches"] != 1.0 || row["ownerEmail"] != owner.Email {
		t.Fatalf("unexpected venues: %s", list.Raw)
	}
	h.expect(h.do("PATCH", "/v1/venues/"+venueID, admin.Token, map[string]any{"description": "Checked by the team"}), 200)

	cities := h.expect(h.do("GET", "/v1/admin/cities", admin.Token, nil), 200)
	if row := cities.find("id", "tangier"); row == nil || row["players"].(float64) < 1 || row["regionName"] == "" {
		t.Errorf("unexpected cities: %s", cities.Raw)
	}
	h.expect(h.do("PATCH", "/v1/admin/cities/taza", admin.Token, map[string]any{"active": true}), 200)
	h.expect(h.do("PATCH", "/v1/admin/cities/taza", admin.Token, map[string]any{"active": false}), 200)
	h.expect(h.do("PATCH", "/v1/admin/cities/atlantis", admin.Token, map[string]any{"active": true}), 404)

	log := h.expect(h.do("GET", "/v1/admin/activity?limit=4", admin.Token, nil), 200)
	for _, action := range []string{"venue.status", "venue.edited", "city.opened", "city.closed"} {
		if log.find("action", action) == nil {
			t.Errorf("the log lacks %s: %s", action, log.Raw)
		}
	}
}
