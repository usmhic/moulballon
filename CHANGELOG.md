# Changelog

All notable changes to Moul Ballon are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

First public release.

### Fixed

- Owners can add a pitch from the website again: the form sent a setting that the
  API only takes for an existing pitch, and refused.
- Owners see their latest past bookings first, not the oldest ones.
- The phone app sends the profile picture people choose; before, it always failed.
- Times are right on phones and browsers that don't know yet that Morocco moved to
  UTC for good on 20 September 2026: they showed games an hour late.

### Added

- An admin panel at `/admin`: thirty days of bookings, accounts (suspend, restore,
  name an admin), venues, bookings, refunds to make, games, groups, cities, and a
  log of what each admin did. `moulballon admin <email>` makes the first admin.
  [A guide](docs/administration.md) says what each decision does.
- Suspended accounts: signed out at once, told why by e-mail, and hidden from the
  public lists until they are restored.
- Venue owners have a space of their own at `/owner`, with a menu, a page for their
  venues, and first steps from an empty account to a venue players can book.
  Everyone lands on their own page after signing in.
- An iPhone and Android app for players (`mobile/`): find and join games, organise
  one, book a pitch and pay for it, groups, players, notifications and profile, in
  four languages, light and dark, with the phone's own controls. It fits small phones,
  tablets and phones on their side, and only talks to an API over HTTPS.
- The phone app for venue owners: it asks what brings you there, then shows owners their
  day, their bookings (with who came and who didn't) and their venues, where they set up
  details, pitches, hours, photos and closures. One tap goes from owning to playing.
- `docker compose --profile https up` puts the website and the API behind HTTPS, with
  certificates that renew by themselves.
- `POST /v1/bookings/{id}/checkout?app=true` brings players back to the phone app
  after paying, through `moulballon://`.

- Made for the thumb on phones: the button to join a game stays above the tab
  bar, the filters of the games page fold away, choosing a photo is enough to
  send it, number fields open the number keyboard, and buttons answer the tap.
- The installed web app opens faster and has a page of its own without signal,
  which leaves by itself when the signal is back.
- Pickup games: create public or private games with a level, price and player
  limit, join, leave, waiting list, invitations, reminders and endorsements.
- Groups with members, admins and recurring games.
- Connections between players and a notification centre.
- Venue pages with pitches, opening hours, photos and a map, and booking of
  free slots, paid in cash at the venue or online by card through CMI.
- Owner space to manage venues, pitches, prices, photos and bookings.
- French, English, Arabic and Spanish interface, with right-to-left layout in
  Arabic.
- All of Morocco: the twelve regions and about forty cities, twelve of them
  open from the start, a city menu on the games and venues pages, and demo
  data in Tangier, Casablanca, Rabat, Marrakech and Agadir. Cities carry a
  `countryCode` for later expansion.
- A brand identity: a logo in Latin and Arabic lettering (`brand/`), a palette of
  pitch green and training-bib orange built for contrast (WCAG AA for text),
  self-hosted Archivo and Cairo typefaces, home screen icons, a sharing picture,
  and a design guide in `docs/design.md`.
- The spots bar shows one segment per player, with the next free spot in orange.
- A script that takes the README's screenshots from the demo data
  (`pnpm --dir web screenshots`).
- A project website (`docs/site/`), published to GitHub Pages by a workflow each time it changes on
  `main`: a business pitch in French, English, Arabic and Spanish with its own titles, layout and
  link previews, then technical pages in English with the architecture, the guides, the API
  reference, how to contribute and how to start with an AI coding assistant.
- REST API described by OpenAPI 3.1, with a test that keeps the two in step.
- Docker images for the API and the web app, and a Docker Compose stack that
  starts the whole app with demo data.
- CI that checks formatting, lint, types, unit tests, builds, and browser tests
  against the Docker stack; images published to the GitHub Container Registry
  for each version tag.
- Examples: a script that uses the API without dependencies, and a push
  gateway that receives the API's notifications.
- `PUSH_WEBHOOK_SECRET`, which signs push webhook requests with HMAC-SHA256.
- `TRUST_PROXY`, and the web app now passes the visitor's address to the API,
  so the sign-in limit applies per visitor.
- Demo data in French, with bookings that fill the venue owner's dashboard.
- Documentation: architecture, configuration, deployment, development, API,
  payments and push notifications.
- Optional Compose profiles, off by default: `storage` (S3-compatible photo
  storage with SeaweedFS), `mail` (Mailpit inbox for the app's e-mails) and
  `backup` (daily `pg_dump` with a retention period).
- A sign-out button on the "Moi" page. Until now there was no way to sign out
  from the interface.
- Scaling and hosting guide, a four-chapter tutorial for newcomers, and
  `AGENTS.md` (with `CLAUDE.md` and Copilot instructions) for AI coding tools.
- A test that every value of the API's enumerations shown in the interface has a
  translation.

### Changed

- Moul Ballon is now licensed under the AGPL-3.0-or-later instead of MIT, with a paid commercial licence for
  those who need to keep their changes private. Copies already obtained under MIT stay under MIT. See
  [LICENSING.md](LICENSING.md). Contributors accept a short [agreement](CLA.md).
- The `.env.example` files hold only the settings you are likely to change; the
  full list is in `docs/configuration.md`. Existing `.env` files keep working.
- `docker-compose.yml` passes the photo storage, CMI gateway, CORS and proxy
  address settings through.
- Docker images use Alpine 3.25, and the workflows use the latest major
  versions of their actions.
- Published images get `1.2.3`, `1.2`, `latest` and `sha-<commit>` tags on a
  version tag, and `main` on each merge into `main`, with a title and
  description shown on the registry.
  The web image builds its JavaScript once, on the build machine, so
  multi-platform builds are faster, and CI reuses image layers between runs.
- Dependabot leaves PostgreSQL major versions alone, since they need a data
  upgrade.
- The demo accounts' password is now `demo-password`, and the default local
  database password is `local-dev-password`. A local database created with the
  old defaults needs `POSTGRES_PASSWORD` or `DATABASE_URL` set to the old
  password, or a fresh start with `docker compose down -v`.

- Every page was reviewed on phones, tablets and wide screens, in French and
  Arabic. Filters are tidier, the panel to join a game or book a pitch comes
  right after the details on phones, "Moi" gathers shortcuts to players,
  connections and the owner and admin spaces, and games and venues without a
  photo show a drawn pitch. Buttons and fields are easier to tap.
- The browser-test CI job stops after 30 minutes instead of hanging on a
  stuck download.

### Fixed

- Values that a database column cannot hold (a number too large, a NUL
  character) return a 400 error instead of a server error, and the OpenAPI
  contract describes the error every endpoint can return.
- Photo uploads larger than 512 kB failed in the web app's production build.
- After a form action, such as uploading a photo, owner and group pages went
  back to their first tab and lost the filters.
- Missing and untranslated French, English and Arabic text.
- Times in Africa/Casablanca were wrong in minimal Docker images, which lack
  time zone data.
- Map loading in production builds, and layout overflows on small screens,
  including cut-off labels in the venue page's day picker.

[Unreleased]: https://github.com/usmhic/moulballon/commits/main
