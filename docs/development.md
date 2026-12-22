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

The interface is in French (the default), English and Arabic, which is shown
right to left. Strings live in `web/src/lib/i18n/{fr,en,ar}.ts`. A unit test
checks that all three languages have the same keys and use only the
placeholders of the French message,
so add a string to all three files at once. Plural forms follow
`Intl.PluralRules`, which has more forms in Arabic.

The API returns English error messages with a stable `code`; the web app shows
its own translated message for each code.

## Commits and pull requests

Work on a branch from `dev` and open the pull request against `dev`; `main`
only receives releases from `dev`. See
[CONTRIBUTING](../CONTRIBUTING.md).
