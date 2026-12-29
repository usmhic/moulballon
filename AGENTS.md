# AGENTS.md

Guide for AI coding agents working on Moul Ballon. Humans are welcome too: it
is the shortest accurate summary of how to build, test and change the project.

## What this is

Moul Ballon is a pickup football and pitch booking app for Morocco, in French
(default), English, Arabic (right to left) and Spanish.

- `api/`: Go 1.27 REST API, background worker and CLI in one binary
  (`moulballon`). PostgreSQL 18 with hand-written SQL (pgx), embedded goose
  migrations, OpenAPI 3.1 contract in `api/openapi/openapi.yaml`.
- `web/`: SvelteKit 3 (Svelte 5 runes), Tailwind CSS 4, Node adapter. Server
  rendered; every change is a form action. Talks only to the API, through a
  client typed from the OpenAPI contract.
- `mobile/`: Expo (React Native) app for players and venue owners on iPhone and Android, its own
  pnpm package. It shares texts, formats and API types with the web app by
  importing `web/src/lib` as `#lib/*`. Read `mobile/README.md` first.
- `examples/`: an API client script and a push gateway, both tested in CI.
- `docs/`: architecture, scaling, configuration, deployment, development, API,
  payments, push notifications, and a tutorial. `docs/site/` turns them into the
  website on GitHub Pages; see `docs/site/README.md`.

## Setup and commands

Requirements: Go 1.27, Node.js 24 with pnpm 11 (`corepack enable`), Docker with
Compose, `make`, golangci-lint 2. Run everything from the repository root.

```sh
make install          # web dependencies and Go modules
make dev-db           # PostgreSQL on 127.0.0.1:5432
cp api/.env.example api/.env && cp web/.env.example web/.env
make dev-api          # API on :8080 (migrates on start)
make seed             # demo data; every demo account uses "demo-password"
make dev-web          # web app on :5173
docker compose up --build   # or: the whole stack on :3000 with demo data
```

Checks (CI runs the same targets):

```sh
make format-check     # gofmt + Prettier   (make format to fix)
make lint             # golangci-lint, ESLint, Redocly
make typecheck        # go vet + svelte-check
make test             # Go (-race) + Vitest + examples
make build
make mobile           # lint, types, tests and bundle of the phone app
```

- Database tests run only when `TEST_DATABASE_URL` points to a disposable
  database; the API tests drop and recreate its `public` schema. See
  `docs/development.md`.
- Browser tests: start the stack with `docker compose up -d --wait db api web`,
  run `docker compose run --rm seed`, then `make test-e2e`. Sign-in is limited
  to 10 attempts a minute per address, so wait a minute between full runs.

## Repository map

| Path                                                           | What lives there                                                  |
| -------------------------------------------------------------- | ----------------------------------------------------------------- |
| `api/cmd/moulballon/`                                          | CLI entry point: serve, worker, migrate, seed, admin...           |
| `api/internal/api/`                                            | HTTP handlers; `server.go` `Routes()` lists every route           |
| `api/internal/domain/`                                         | Types, enums and rules without I/O (slots, deadlines)             |
| `api/internal/store/`                                          | SQL queries, one method per statement or transaction              |
| `api/internal/{auth,httpx,payments,push,mail,storage,worker}/` | Cross-cutting pieces                                              |
| `api/migrations/`                                              | Numbered SQL migrations (goose), embedded in the binary           |
| `api/openapi/openapi.yaml`                                     | The API contract                                                  |
| `web/src/routes/(site)/`                                       | Pages for players and visitors: `+page.server.ts`, `+page.svelte` |
| `web/src/routes/(workspace)/`                                  | `/owner` and `/admin`, in the frame of `components/workspace/`    |
| `web/src/lib/server/`                                          | API client, session cookies, form helpers, guards                 |
| `web/src/lib/i18n/{fr,en,ar,es}.ts`                            | Messages; French is the reference                                 |
| `brand/`                                                       | Logo files; `pnpm --dir web icons` redraws the icons              |
| `web/src/app.css`                                              | Colour, type and component tokens; see `docs/design.md`           |
| `web/src/lib/api/schema.d.ts`                                  | Generated from the contract; never edit by hand                   |
| `mobile/app/`, `mobile/src/`                                   | Screens of the phone app, and what they share                     |
| `mobile/walkthrough/`                                          | Steps run on simulators (`mobile-native.yml`)                     |
| `web/e2e/`                                                     | Playwright tests                                                  |
| `web/scripts/screenshots.mjs`                                  | Takes `docs/images/*.png` from the demo data                      |

## How to make common changes

**New or changed endpoint**

1. Add the handler in `api/internal/api/<area>.go` (signature
   `func (s *Server) x(w http.ResponseWriter, r *http.Request) error`; return
   `httpx` errors) and the route in `Routes()` with its access level.
2. Put rules in `api/internal/domain/` and SQL in `api/internal/store/`.
3. Describe it in `api/openapi/openapi.yaml`. `TestOpenAPIContract` fails when a
   route is missing from the contract.
4. Run `make api-types` and commit `web/src/lib/api/schema.d.ts`; CI fails if it
   is out of date.
5. Add Go tests (handlers are tested against a real database in `api_test.go`).

**New page or form**: `+page.server.ts` loads with
`createApi(locals.token, locals.locale)` and `must(...)`; actions return
`failed(r)` on API errors. Point forms at actions with
`actionUrl(page.url, 'name')` from `#lib/actions.js`, never a bare `?/name`, so
the page keeps its tab and filters. Guard pages with `requireUser`,
`requireOwner` or `requireAdmin`. In the admin panel, actions go through
`adminChange` and buttons that count at once through `ConfirmButton`; the API logs
the change (`adminDo` in `api/internal/api/admin.go`).

**New text**: add the key to `fr.ts` first, then `en.ts`, `ar.ts` and `es.ts`
with the same placeholders; `i18n.test.ts` checks all four. Plural messages are objects
keyed by CLDR category (`one`, `few`, `many`, `other`…) and read `n`.

**Shared code**: files of `web/src/lib` that `mobile/` imports (`api/`, `format.ts`,
`cities.ts`, `notifications.ts`, `bookings.ts`, `venue-steps.ts`, `i18n/translate.ts` and the messages) must not use
Svelte, `$app` or Node. Run `make mobile` after changing them.

**Database change**: add the next numbered file in `api/migrations/` with
`-- +goose Up` and `-- +goose Down` sections. Keep it backward compatible with
the running code (add columns as nullable or with defaults).

**New setting**: read it in `api/internal/config/config.go` (empty means
unset), document it in `docs/configuration.md` and, for Compose, pass it in
`docker-compose.yml`. The `.env.example` files stay minimal: add it there only
when most people must set it.

## Conventions

- Conventional Commits (`feat(api): …`, `fix(web): …`, `docs: …`). Branch from
  `main`, open pull requests against `main`, the only long-lived branch;
  releases are version tags on it.
- Go: gofmt/goimports, golangci-lint config in `api/.golangci.yml`, wrap errors
  with context, no global state outside `main`. Times are stored in UTC and
  shown in `Africa/Casablanca`.
- TypeScript: strict, Prettier (printWidth 100, single quotes, trailing
  commas), ESLint. Svelte 5 runes only.
- API errors are English with a stable `code`; the web app translates codes.
- UI: works from 360 px wide, right to left in Arabic, keyboard accessible.
  Use the `pitch`, `bib`, `sun`, `ink`, `muted`, `line` and `surface` colours
  and the `.btn-*`, `.card`, `.chip`, `.input`, `.h1` classes from
  `web/src/app.css` rather than new colours or one-off styles. Use logical
  properties (`ms-`, `pe-`, `start-`) so layouts flip in Arabic.
- The website has its own texts in `docs/site/content/`: the pitch in four languages,
  the technical pages (`tech.mjs`) in English. Update
  them when a feature they describe changes. New guides go in `docs/site/site.mjs`.
- Update `CHANGELOG.md` under "Unreleased" for anything users or operators
  notice, and the docs when behaviour or settings change.

## Never

- Add a dependency whose licence conflicts with the AGPL or with selling a commercial licence. MIT, BSD,
  ISC, Apache-2.0, MPL-2.0 and LGPL are fine; GPL, AGPL and non-commercial ones are not.
- Commit secrets or real credentials. Example values must be obviously fake.
- Edit a migration that has been released; add a new one.
- Edit `web/src/lib/api/schema.d.ts` by hand.
- Rename or remove routes, response fields, settings or env variables without a
  migration path and a "Breaking" note in the changelog.
- Skip, disable or weaken tests to make CI pass.
- Add a new service to the stack without making it optional (a Compose profile
  and a setting whose default keeps today's behaviour). See `docs/scaling.md`.
