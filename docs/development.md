# Development

## Requirements

- [Go](https://go.dev/dl/) 1.27 or later
- [Node.js](https://nodejs.org/) 24 (see `web/.nvmrc`; 22.17 or later works)
  with [pnpm](https://pnpm.io/) 11, for example through `corepack enable`
- [Docker](https://docs.docker.com/get-docker/) with Compose, for the database
  and the full stack
- `make`
- [golangci-lint](https://golangci-lint.run/) 2, to lint the Go code

## Run it locally

```sh
make install            # web dependencies and Go modules
make dev-db             # PostgreSQL 18 on 127.0.0.1:5432
cp api/.env.example api/.env
cp web/.env.example web/.env
make dev-api            # API on http://localhost:8080, migrates on start
make seed               # demo data, in another terminal
make dev-web            # web app on http://localhost:5173, with hot reload
```

`make dev-api` and `make seed` read `api/.env`. The demo accounts all use the
password `demo-password`; see the [README](../README.md#quick-start-with-docker)
for the list. Run `make help` to see every target.

The [README](../README.md#project-structure) shows the folder layout and
[architecture](architecture.md) how the parts fit together.

## Checks

These are the same checks CI runs on every pull request:

```sh
make format-check   # gofmt and Prettier
make lint           # golangci-lint, ESLint, OpenAPI lint
make typecheck      # go vet and svelte-check
make test           # Go and web unit tests, examples
make build          # API binary and web build
make mobile         # lint, types, tests and bundle of the phone app
```

`make format` fixes formatting.

### Go tests

Tests that need a database are skipped unless `TEST_DATABASE_URL` points to an
empty database they can use. With `make dev-db` running:

```sh
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec db \
  createdb -U moulballon moulballon_test
export TEST_DATABASE_URL=postgres://moulballon:local-dev-password@localhost:5432/moulballon_test?sslmode=disable
make test-api
```

### Browser tests

The Playwright tests run against the full stack with demo data, on a desktop
and a mobile screen size:

```sh
docker compose up --build -d --wait db api web
docker compose run --rm seed
cd web && pnpm exec playwright install chromium && cd ..
make test-e2e
```

Set `E2E_BASE_URL` to test another address. The sign-in limit allows 10
attempts a minute from one address, so wait a minute between repeated full
runs.

### Phone app

`make mobile` needs no simulator. The **Mobile native** workflow does the rest: it
builds the app for both platforms and walks through it on an Android emulator and an
iPhone simulator with the demo data. See [the app's README](../mobile/README.md).

## Changing the API

1. Change the handler in `api/internal/api/` and the queries in
   `api/internal/store/`.
2. Describe the change in `api/openapi/openapi.yaml`. A contract test checks
   that every route is described there.
3. Run `make api-types` to regenerate the web app's types from it, and commit
   both files. CI fails if they differ.

Database changes go in a new numbered file in `api/migrations/`.
Never edit a migration that has been released.

## Translations

The interface is in French (the default), English, Arabic, which is shown
right to left, and Spanish. Strings live in
`web/src/lib/i18n/{fr,en,ar,es}.ts`. A unit test checks that every language has
the same keys and uses only the placeholders of the French message, so add a
string to all four files at once. Plural forms follow `Intl.PluralRules`, which
has more forms in Arabic.

City names come from the API in English, French and Arabic. Spanish pages show
the French name (Tanger, Tétouan), which is also the usual Spanish spelling
for most Moroccan cities.

To add a language:

1. Copy `en.ts` to a new file named with its two-letter code and translate it.
2. Add the code to `locales`, `dictionaries` and `localeNames` in
   `web/src/lib/i18n/index.ts`, and to `intlLocale` in `web/src/lib/format.ts`.
3. Add it to `Locales` in `api/internal/domain/enums.go`, to the `Locale` enum
   in `api/openapi/openapi.yaml` (then `make api-types`), and to the
   `users_locale_check` constraint in a new migration, as
   `00003_spanish_locale.sql` does for Spanish.
4. Give the password reset e-mail a translation in `api/internal/api/auth.go`.
   Languages that CMI's payment page doesn't offer fall back to French in
   `api/internal/payments/payments.go`.

The API returns English error messages with a stable `code`; the web app shows
its own translated message for each code.

## Screenshots

The pictures in the README and in [design](design.md#screenshots) are taken by
`web/scripts/screenshots.mjs` from the demo data, so they can be refreshed
whenever the interface changes:

```sh
docker compose up --build -d && docker compose run --rm seed
pnpm --dir web exec playwright install chromium   # once
pnpm --dir web screenshots                        # writes docs/images/*.png
```

The script signs in as the demo accounts, sets the language with the
`mb_locale` cookie and hides maps, whose tiles would change the pictures from
one run to the next. Set `E2E_BASE_URL` and `API_URL` for a stack on other
ports, or `CDP_URL` to use a Chromium that is already running.

## Commits and pull requests

Work on a branch from `main` and open the pull request against `main`, the
only long-lived branch; releases are version tags on it. See
[CONTRIBUTING](../CONTRIBUTING.md).
