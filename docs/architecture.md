# Architecture

This page explains how Moul Ballon works today. [Scaling and hosting](scaling.md)
covers how to run it for more players, and the [tutorial](tutorial/README.md)
walks through the code with a real request.

Moul Ballon has four parts: a PostgreSQL database, a Go API that owns all data
and rules, a SvelteKit web app that renders pages on the server and talks
to the API, and a phone app for players and venue owners that talks to the same API.

```text
 Browser ──HTML/forms──▶ Web app (SvelteKit, Node.js) ──REST + JSON──▶ API (Go) ──▶ PostgreSQL 18
    │                    Phone app (Expo) ──REST + JSON───────────────▶  │ │
    └──────────── photos (/media/...) ─────────────────────────────────┘ ├─▶ disk or S3 store
                                                                         ├─▶ SMTP server (password resets)
 Card payment page (CMI) ◀──redirect── API ◀──callback── CMI             └─▶ push gateway (webhook)
```

## API (`api/`)

One Go binary, `moulballon`, with a command per role:

| Command       | Does                                                                            |
| ------------- | ------------------------------------------------------------------------------- |
| `serve`       | HTTP API on `HTTP_ADDR`, plus the background jobs unless `WORKER_ENABLED=false` |
| `worker`      | Only the background jobs; `--once` runs each job once and exits                 |
| `migrate`     | `up`, `down`, `status` or `version` of the database schema                      |
| `seed`        | Loads demo data (development and test only)                                     |
| `admin`       | Makes the account with the given e-mail an admin                                |
| `healthcheck` | Exits 0 when the local API answers `/healthz` (used by the Docker health check) |
| `version`     | Prints the version                                                              |

Packages under `api/internal/`:

- `api`: HTTP handlers, one file per area (auth, players, venues, bookings,
  games, groups, notifications, admin). `Routes()` lists every route, and a test
  checks it against the OpenAPI contract in `api/openapi/openapi.yaml`, so the
  contract cannot drift from the code.
- `domain`: types and rules with no I/O: enumerations, slot generation, the
  booking window (up to 60 days ahead, 1 to 3 slots), cancellation deadlines
  (2 hours before kickoff), validation.
- `store`: hand-written SQL on [pgx](https://github.com/jackc/pgx). Each method
  is one statement or one transaction.
- `auth`: argon2id password hashes, signed access tokens (15 minutes by default)
  and refresh tokens that are stored as hashes and replaced on every use. Using
  an old refresh token again signs that session out everywhere.
- `httpx`: JSON responses, typed errors, request IDs, logging, CORS, rate
  limits (sign-in and sign-up: 10 at once, then 10 a minute per client address).
- `payments`: the payment provider interface, with CMI and a sandbox.
- `push`, `mail`, `storage`: push webhook, SMTP and photo storage (disk or S3).
- `worker`: background jobs. Each one claims its work with
  `UPDATE ... RETURNING` or `SKIP LOCKED`, so several replicas can run them at
  once.

| Job                      | Every      | Does                                                             |
| ------------------------ | ---------- | ---------------------------------------------------------------- |
| `push`                   | 5 seconds  | Sends new notifications to the push gateway, once each           |
| `expire-unpaid-bookings` | 1 minute   | Frees slots whose online payment was not completed in 15 minutes |
| `game-reminders`         | 1 minute   | Reminds players 2 hours before their game                        |
| `complete-past`          | 5 minutes  | Marks finished games and bookings as completed                   |
| `materialize-schedules`  | 15 minutes | Creates the next games of each group's weekly schedule           |
| `cleanup-tokens`         | 1 hour     | Deletes expired refresh and password reset tokens                |

### Data

The schema is in `api/migrations/` and is applied with
[goose](https://github.com/pressly/goose); the migrations are embedded in the
binary. It needs PostgreSQL 18 (ids are `uuidv7()`) and only contrib extensions
that ship with every PostgreSQL: `citext`, `cube`, `earthdistance`,
`btree_gist` and `pg_trgm`.

- `admin_actions` holds what admins did. A change and its line in the log are one
  transaction, so neither exists without the other.
- Suspending an account hides its venues and games with a condition in the
  queries; nothing about them changes, so restoring it brings back everything as
  it was.
- An exclusion constraint on `bookings` makes double booking a pitch
  impossible, even with two requests at the same instant.
- "Near me" searches for venues and games use `earthdistance` with GiST
  indexes, so PostGIS is not needed.
- Cities and regions are rows: the twelve regions of Morocco and about forty
  cities ship with the migrations, and opening a city is a matter of setting
  `active` on it from the admin page. Each region carries an ISO country code
  (`MA`), returned as `countryCode` on every city, so a second country is more
  rows, not a new schema. See [scaling](scaling.md#new-cities-and-countries).
- Times are stored in UTC. Venues and schedules have their own time zone
  column (`Africa/Casablanca` for now); slots are computed in it, and the time
  zone database is embedded in the binary.

## Web app (`web/`)

[SvelteKit](https://svelte.dev/docs/kit) with Svelte 5, Tailwind CSS 4 and the
Node adapter. Every page is rendered on the server and every change is a form
action, so the app works before its JavaScript loads and progressively enhances
forms when it does.

- **Three kinds of people, one site:** `src/routes/(site)/` holds the pages for
  players and visitors, and `src/routes/(workspace)/` the ones where people
  work: `/owner` for venue owners and `/admin` for admins. Each group has its own
  frame (`SiteFrame.svelte`, `workspace/Shell.svelte`), and `src/lib/roles.ts`
  says where someone lands after signing in. The role comes from the API on every
  request, so a change counts at once.
- **API access:** `src/lib/server/api.ts` is an
  [openapi-fetch](https://openapi-ts.dev/openapi-fetch/) client typed from the
  OpenAPI contract (`src/lib/api/schema.d.ts`, generated by `make api-types`).
  Only the web server calls the API.
- **Sessions:** the access and refresh tokens live in `httpOnly` cookies and
  never reach browser JavaScript. `hooks.server.ts` refreshes the access token
  when it is about to expire and forwards the visitor's address to the API in
  `X-Forwarded-For`, so the API's rate limits apply per visitor.
- **Languages:** `src/lib/i18n/` holds French (the reference), English,
  Arabic and Spanish messages, with plural forms. The language comes from the
  `mb_locale` cookie, then the account's setting, then the browser's
  `Accept-Language`. Arabic pages are rendered right to left.
- **Maps:** [MapLibre GL](https://maplibre.org) with
  [OpenFreeMap](https://openfreemap.org) tiles by default, loaded only on pages
  with a map. When the tiles cannot load, the page says so and keeps working.

## Phone app (`mobile/`)

An [Expo](https://docs.expo.dev) app for iPhone and Android, for players and
venue owners. It calls the API directly, with the same rules and rights as any client.

- **Shared with the web app:** texts, date and money formats, cities and the
  generated API types come from `web/src/lib`, so both say the same thing.
- **Session:** the tokens stay in the phone's keystore (Keychain or Keystore).
  Requests that need a new access token share one refresh, because each refresh
  token works once.
- **HTTPS only:** an app built for players refuses to start with an unencrypted
  API address. The `https` profile of Docker Compose gives a server one: see
  [deployment](deployment.md#https).
- **Layers:** screens use `parts`, `ui`, `state`, `api`, `device` and `domain`,
  each only the ones after it. ESLint refuses anything else.
- **Native controls:** tab bar, headers, menus, date pickers and segments are
  the system's own, and light, dark and right to left follow the phone and the
  language.
- **Two sides:** the app opens on its first question, on the player's pages or on
  the owner's (`home` in `state/app-state.tsx`, from the rule in
  `domain/mode.ts`). The navigation only knows the pages of the open side, and
  the choice stays on the phone.
- **Not in the app:** the admin panel, which is on the website only.

## Payments

Cash at the venue needs nothing: the booking is confirmed at once. With an
online provider, the booking waits for payment for 15 minutes; the API sends
the player to the provider's page, the provider calls the API back with a
signed result, and the player returns to their booking, on the website or in
the phone app. See
[payments](payments.md).

## Push notifications

Notifications are rows in the `notifications` table, shown in the app. For each
one whose recipient registered a device, the worker POSTs a signed JSON
request to a push gateway that you run, which talks to FCM, APNs or Web Push.
This keeps vendor SDKs and their credentials out of the API. See
[push notifications](push-notifications.md) and the
[push gateway example](../examples/push-gateway/).

## Decisions

- **One binary for the API and the worker.** Small deployments run a single
  container; larger ones can run `serve` with `WORKER_ENABLED=false` next to a
  separate `worker`.
- **PostgreSQL does the hard parts.** Overlap checks, distance search and job
  claiming are done in SQL rather than in application locks, so the API stays
  stateless and can run several replicas.
- **A contract-first API.** The OpenAPI file is the reference for clients, the
  web app's types are generated from it, and tests keep it in step with the
  routes.
- **The web app is a server-rendered client of the public API.** It has no
  database access and no private endpoints, so anything it does, another
  client can do through the same API.
