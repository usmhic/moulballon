<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg">
    <img src="brand/logo.svg" alt="Moul Ballon" height="64">
  </picture>
</h1>

**Find pickup football games, book pitches, and play with your crew.**

Moul Ballon is an open source web and phone app for amateur football across Morocco,
from Tangier to Agadir, in French, Arabic, English and Spanish. Players find a
game or a free pitch near them, organisers fill their teams, and venue owners
take bookings without a notebook. Cities, regions and languages are data:
opening a city is a switch in the admin panel, and the groundwork for other
countries is in place.

**[Visit the project website](https://usmhic.github.io/moulballon/)** for the pitch in four languages.
Its [technical pages](https://usmhic.github.io/moulballon/tech/), in English, cover the architecture, every
guide, and [how to start with an AI coding assistant](https://usmhic.github.io/moulballon/ai/).

[![CI](https://github.com/usmhic/moulballon/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/usmhic/moulballon/actions/workflows/ci.yml)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue.svg)](LICENSE)

<p>
  <img src="docs/images/home.png" alt="Home page with the hero, upcoming games and venues" width="64%">
  <img src="docs/images/game-mobile.png" alt="A game on a phone, with its time, place, price and players" width="25%">
</p>
<p>
  <img src="docs/images/owner.png" alt="Venue owner dashboard with bookings and revenue" width="64%">
  <img src="docs/images/venue-mobile-ar.png" alt="Venue page in Arabic, laid out right to left" width="25%">
</p>
<p>
  <img src="docs/images/admin.png" alt="Admin panel with what waits, the last thirty days and bookings per day" width="64%">
</p>

The iPhone and Android app, here on Android:

<p>
  <img src="docs/site/shots/en/phone-games.webp" alt="The games of the app, with filters for the day and the city" width="23%">
  <img src="docs/site/shots/en/phone-venue.webp" alt="Booking a pitch in the app: the day, the time and the total" width="23%">
  <img src="docs/site/shots/fr/phone-group.webp" alt="The members of a group, in French" width="23%">
  <img src="docs/site/shots/ar/phone-me.webp" alt="The page of a player in Arabic, right to left" width="23%">
</p>

More screenshots (the games list, a game in French, the home page in Spanish
and a player's profile) are in the [screenshot gallery](docs/design.md#screenshots).

## Features

- **Pickup games:** browse games on a list or a map, filter by format and
  level, join or take a spot on the waiting list, and organise your own.
- **Pitch booking:** see each pitch's free slots, book up to three in a row,
  and pay cash at the venue or by card online (CMI, the Moroccan card gateway).
- **Groups:** a crew with its members, invite links and weekly games that are
  scheduled automatically.
- **Players:** profiles with positions and level, connections between players
  and endorsements of each other's skills.
- **Notifications:** in the app, and as push notifications to phones through a
  gateway you run. Password resets go out by e-mail.
- **Venue owners:** a space of their own with venues, pitches, prices, opening
  hours, closures, photos and bookings, and first steps that lead a new owner to
  a venue players can book.
- **All of Morocco:** the twelve regions and their main cities are built in,
  with twelve large cities open from the start; an admin opens more from the
  admin panel. Lists show the player's city first, or the whole
  country to visitors.
- **Administration:** a panel on the website with the figures of the last thirty
  days, every account, venue, booking, game and group, refunds to make, cities,
  and a log of what each admin did. Suspending an account signs it out at once
  and hides what it published. See [running the platform](docs/administration.md).
- **Four languages:** French, Arabic (right to left), English and Spanish,
  chosen from the browser and saved per account.
- **Its own identity:** a logo, a palette of pitch green and training-bib
  orange, and self-hosted typefaces (Archivo and Cairo), with text contrast
  that meets WCAG AA. See [design](docs/design.md).
- **An iPhone and Android app** for players and for venue owners, with the
  phone's own controls, in light and dark: see [`mobile/`](mobile/README.md). The
  first question is what brings you here, and an owner goes from one side to the
  other in a tap. The website works on phones too, from 360px wide, and can be
  added to the home screen.

## Quick start with Docker

You need [Docker](https://docs.docker.com/get-docker/) with Compose v2.

```sh
git clone https://github.com/usmhic/moulballon.git
cd moulballon
docker compose up --build
```

Then open <http://localhost:3000>. The stack loads demo data on the first
start: eight venues and eight games in Tangier, Casablanca, Rabat, Marrakech
and Agadir. Every demo account uses the password `demo-password`:

| Account                    | Role                                      |
| -------------------------- | ----------------------------------------- |
| `yassine@moulballon.test`  | Player who organises games                |
| `salma@moulballon.test`    | Player (also `amine@`, `hamza@`, `nora@`) |
| `owner@moulballon.test`    | Venue owner with eight venues             |
| `newowner@moulballon.test` | Venue owner who just signed up            |
| `admin@moulballon.test`    | Administrator                             |

Card payments use a sandbox that simulates the gateway. The API listens on
<http://localhost:8080>. Stop the stack with `docker compose down`, and add
`-v` to delete its data. To change ports or settings, copy `.env.example` to
`.env` and edit it.

The demo setup is for trying the app on your machine. To run it for real users,
see [deployment](docs/deployment.md).

## Local development

Prerequisites: Go 1.27, Node.js 22.17 or later with
[pnpm](https://pnpm.io/installation) 11 (`corepack enable` installs it), Docker
for the database, and optionally
[golangci-lint](https://golangci-lint.run/welcome/install/) 2.

```sh
make install     # web dependencies and Go modules
make dev-db      # PostgreSQL 18 on localhost:5432
make dev-api     # API on http://localhost:8080; applies migrations
make seed        # demo data (in another terminal)
make dev-web     # web app with hot reload on http://localhost:5173
```

For the phone app, see [`mobile/README.md`](mobile/README.md).

Copy `api/.env.example` to `api/.env` and `web/.env.example` to `web/.env` to
change settings. Run the checks with `make lint format-check typecheck test`,
and see `make help` for everything else. [Development](docs/development.md)
covers tests, the browser tests and the API contract.

## Project structure

```text
api/                  Go API, background worker and CLI (one binary: moulballon)
  cmd/moulballon/       entry point: serve, worker, migrate, seed, admin...
  internal/api/         HTTP handlers, one file per area
  internal/domain/      business rules without I/O (booking windows, slots...)
  internal/store/       PostgreSQL queries
  internal/worker/      background jobs (payments expiry, reminders, pushes)
  internal/...          auth, config, mail, payments, push, storage, seed
  migrations/           SQL migrations, embedded in the binary
  openapi/              OpenAPI 3.1 contract, checked against the routes by tests
brand/                logo files, see docs/design.md
web/                  SvelteKit web app (server-rendered, Node.js)
  src/routes/           pages and form actions: (site) for players, (workspace) for owners and admins
  src/lib/components/   shared Svelte components
  src/lib/i18n/         French, English, Arabic and Spanish messages
  src/lib/server/       API client, session cookies, form helpers
  e2e/                  Playwright browser tests
  scripts/              screenshots for the docs (pnpm screenshots)
mobile/               iPhone and Android app for players and owners (Expo), shares web/src/lib
  app/                  screens, one file per route
  src/                  session, texts, colours and shared controls
  walkthrough/          steps run on simulators in CI
examples/             API client script and push gateway, see examples/README.md
docs/                 architecture, design, configuration, deployment, development
docker-compose.yml    the whole stack with demo data
Makefile              lint, test, build and run commands, also used by CI
```

The three apps keep the usual top-level folders (`api/`, `web/`, `mobile/`) rather than `apps/<name>/`.

## Configuration

The apps are configured with environment variables, and each place you run
them from has a short example file to copy:

| File                                         | Copy to       | Used by                        |
| -------------------------------------------- | ------------- | ------------------------------ |
| [`.env.example`](.env.example)               | `.env`        | `docker compose up`            |
| [`api/.env.example`](api/.env.example)       | `api/.env`    | `make dev-api` and `make seed` |
| [`web/.env.example`](web/.env.example)       | `web/.env`    | `make dev-web`                 |
| [`mobile/.env.example`](mobile/.env.example) | `mobile/.env` | `make dev-mobile`              |

The files hold only what you are likely to change. Every variable, its default
and its meaning is listed in
[configuration](docs/configuration.md).

## Documentation

Everything below is also on the [project website](https://usmhic.github.io/moulballon/),
built from this repository by [docs/site](docs/site/README.md).

- [Tutorial](docs/tutorial/README.md): a guided first hour with the code, start here
- [Architecture](docs/architecture.md): components, data flow and key decisions
- [Design](docs/design.md): colours, typography, components, accessibility and screenshots
- [Scaling and hosting](docs/scaling.md): from one server to many, new cities and countries, hosting, costs and optional services
- [Configuration](docs/configuration.md): every environment variable
- [Deployment](docs/deployment.md): images, HTTPS, database, updates, backups
- [Running the platform](docs/administration.md): the admin panel, page by page, and what each decision does
- [Development](docs/development.md): setup, tests, translations, screenshots, the API contract
- [Phone app](mobile/README.md): run it, how it is built, native controls
- [API](docs/api.md): authentication, errors and conventions of the REST API
- [Payments](docs/payments.md): cash, the CMI gateway and the sandbox
- [Push notifications](docs/push-notifications.md): the webhook and its signature
- [Examples](examples/README.md)
- [AGENTS.md](AGENTS.md): commands and conventions for AI coding agents (and humans in a hurry)

## Open source

Moul Ballon is built in the open and welcomes contributions of every size:
translations, bug reports, design and code. Start with the
[tutorial](docs/tutorial/README.md), a guided first hour with the code, and
[CONTRIBUTING.md](CONTRIBUTING.md). The project uses only open source building blocks (Go,
PostgreSQL, SvelteKit, Tailwind CSS, MapLibre, OpenStreetMap data and
Fontsource fonts), so you can run every part of it yourself.

## Contributing, security and license

Contributions are welcome; read [CONTRIBUTING.md](CONTRIBUTING.md) first and
follow the [code of conduct](CODE_OF_CONDUCT.md). Report security problems
privately as described in [SECURITY.md](SECURITY.md).

Moul Ballon is free software under the [GNU Affero General Public License v3.0 or later](LICENSE), for
businesses too. To keep your changes private or build it into a closed product, you need a
[commercial licence](LICENSING.md).

The typefaces are
[Archivo](https://github.com/Omnibus-Type/Archivo) and
[Cairo](https://github.com/Gue3bara/Cairo), both under the SIL Open Font
License and served from the app itself through
[Fontsource](https://fontsource.org). Map data ©
[OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, served
by [OpenFreeMap](https://openfreemap.org).
