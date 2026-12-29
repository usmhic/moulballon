# 2. Follow the ball

In chapter 1 you clicked **Confirmer la réservation**. Let's follow that one
click from the browser to the database and back, pass by pass. Open the files
as you go; every path below is relative to the repository root.

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Web app (SvelteKit)
    participant A as API (Go)
    participant D as PostgreSQL
    B->>W: POST form "book"
    W->>A: POST /v1/bookings (Bearer token)
    A->>D: read pitch and opening hours
    A->>A: check the booking window
    A->>D: INSERT booking (exclusion constraint)
    A->>D: INSERT notification for the owner
    A-->>W: 201 Created + booking JSON
    W-->>B: 303 redirect to /bookings/{id}
```

## Pass 1: the form, in the browser

`web/src/routes/(site)/venues/[id]/+page.svelte` draws the slot buttons and a plain
HTML form that posts to the page's `book` action. Because it is a real form,
booking works even before the page's JavaScript has loaded; when it has, Svelte
enhances the form so the page does not reload.

## Pass 2: the form action, on the web server

`web/src/routes/(site)/venues/[id]/+page.server.ts`, action `book`:

- sends anyone who is signed out to `/login`, remembering where they were;
- reads the form fields with small helpers from `web/src/lib/server/forms.ts`;
- calls the API with a typed client:
  `createApi(locals.token, locals.locale).POST('/v1/bookings', { body: … })`.
  The client (`web/src/lib/server/api.ts`) adds the access token, the language
  and the visitor's address. Its types come from the OpenAPI contract, so a
  typo in a field name fails `pnpm check` instead of failing at run time;
- on an error, returns `failed(r)`, which hands the API's error code back to the
  page to show in the right language; on success, redirects to the booking.

Where did `locals.token` come from? `web/src/hooks.server.ts` runs before every
request: it reads the session cookies, refreshes the access token when it is
about to expire, and loads the signed-in user.

## Pass 3: the route, in the API

`api/internal/api/server.go` lists every route in `Routes()`:

```go
{"POST", "/v1/bookings", User, s.createBooking},
```

`User` is the access level. The `guard` function in the same file checks the
`Authorization: Bearer …` token and refuses the request with `401` before the
handler runs if it is missing or expired.

## Pass 4: the handler

`createBooking` in `api/internal/api/bookings.go` is the heart of the move:

1. **Decode and validate** the JSON body. Problems are collected per field with
   `domain.Problems`, so the form can show every mistake at once.
2. **Load the pitch** (`store.PitchInfo`) and refuse inactive pitches or
   unpublished venues.
3. **Check the booking window** with `domain.CheckBookingWindow` in
   `api/internal/domain/schedule.go`: not in the past, at most 60 days ahead,
   inside opening hours, aligned with the pitch's slots. This package has no
   database or HTTP code, which makes it quick to test.
4. **Save** with `store.CreateBooking`, and **notify** the venue owner.
5. Answer `201 Created` with the booking as JSON.

## Pass 5: the database has the final say

`store.CreateBooking` in `api/internal/store/bookings.go` is one transaction
with plain SQL. The real goalkeeper is in the schema,
`api/migrations/00001_init.sql`:

```sql
CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
    pitch_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
) WHERE (status IN ('pending_payment', 'confirmed'))
```

Two bookings on the same pitch with overlapping times cannot both exist. If two
API copies insert at the same instant, PostgreSQL rejects one with error
`23P01`. The store turns that into `ErrSlotTaken`, the handler into
`409 slot_taken`, and the web app into "Ce créneau vient d'être réservé par
quelqu'un d'autre."

## Pass 6: the notification

`s.notify` (in `server.go`) inserts a row in `notifications`. Karim sees it the
next time a page loads. Every 5 seconds, the background worker
(`api/internal/worker/`) picks up new notifications and, for recipients with a
registered phone, sends them to the push gateway. See
[push notifications](../push-notifications.md).

## Quiz

<details>
<summary>1. Where would you add a rule like "no bookings on Eid al-Fitr"?</summary>

In `api/internal/domain/`, next to `CheckBookingWindow`, with a unit test, and
call it from the handler. Rules live in `domain` so they can be tested without
a database. Owners can already close a pitch for a day with closures
(`/v1/pitches/{id}/closures`), which the store checks too.

</details>

<details>
<summary>2. Why does the API, and not the web app, decide whether a slot is free?</summary>

Because the web app is only one client. A mobile app or a script (see
`examples/api-client`) uses the same API, so the rules must live there. The web
app never talks to the database.

</details>

<details>
<summary>3. The handler already checked the slot. Why is the exclusion constraint still needed?</summary>

Two requests can pass the check at the same moment, on two API copies, before
either has saved. Only the database sees both inserts, so only it can refuse
the second one. This is what lets the API run as many copies as you like (see
[scaling](../scaling.md)).

</details>

Next: [3. Your first goal](03-your-first-goal.md).
