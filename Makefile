# Common tasks. Run `make help` for the list. CI runs the same targets.

SHELL := /bin/bash
WEB    := pnpm --dir web
MOBILE := pnpm --dir mobile
# Formats the Markdown, YAML and examples outside web/ (web/ has its own setup).
PRETTIER := web/node_modules/.bin/prettier
DEV_COMPOSE := docker compose -f docker-compose.yml -f docker-compose.dev.yml
# Loads api/.env, when present, before running the API locally.
API_ENV := set -a; if [ -f api/.env ]; then . api/.env; fi; set +a;

.DEFAULT_GOAL := help

.PHONY: help
help: ## Show this help
	@grep -hE '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  %-14s %s\n", $$1, $$2}'

.PHONY: install
install: ## Install the web dependencies and download the Go modules
	$(WEB) install --frozen-lockfile
	cd api && go mod download

# ---- Checks ------------------------------------------------------------

.PHONY: lint lint-api lint-web lint-openapi
lint: lint-api lint-web lint-openapi ## Run every linter
lint-api: ## Lint the Go code of the API and the examples (golangci-lint)
	cd api && golangci-lint run ./...
	cd examples/push-gateway && golangci-lint run --config ../../api/.golangci.yml ./...
lint-web: ## Lint the web app (Prettier and ESLint)
	$(WEB) lint
lint-openapi: ## Lint the OpenAPI contract (Redocly)
	cd api/openapi && npx --yes @redocly/cli@2 lint openapi.yaml --config redocly.yaml

.PHONY: format format-check
format: ## Format all code
	gofmt -w api examples
	$(WEB) format
	$(PRETTIER) --write .
format-check: ## Check formatting without changing files
	@unformatted="$$(gofmt -l api examples)"; \
	if [ -n "$$unformatted" ]; then echo "Run make format. Not formatted:"; echo "$$unformatted"; exit 1; fi
	$(WEB) exec prettier --check .
	$(PRETTIER) --check .

.PHONY: typecheck
typecheck: ## Type-check the Go and TypeScript code
	cd api && go vet ./...
	cd examples/push-gateway && go vet ./...
	$(WEB) check

.PHONY: test test-api test-web test-examples test-e2e
test: test-api test-web test-examples ## Run the unit and integration tests
test-api: ## Go tests; set TEST_DATABASE_URL to include the database tests
	# One package at a time: the database tests of several packages share TEST_DATABASE_URL.
	cd api && go test -race -p 1 ./...
test-examples: ## Tests of the examples
	cd examples/push-gateway && go test ./...
	node --check examples/api-client/client.mjs
test-web: ## Web unit tests (Vitest)
	$(WEB) test
test-e2e: ## Browser tests (Playwright) against a running stack, see docs/development.md
	$(WEB) test:e2e

.PHONY: api-types
api-types: ## Regenerate the web app's types from the OpenAPI contract
	$(WEB) api:types

# ---- Mobile app --------------------------------------------------------

.PHONY: mobile-install mobile dev-mobile
mobile-install: ## Install the dependencies of the phone app
	$(MOBILE) install --frozen-lockfile
mobile: ## Lint, type-check, test and bundle the phone app
	$(MOBILE) lint
	$(MOBILE) check
	$(MOBILE) test
	$(MOBILE) bundle
dev-mobile: ## Start the phone app's development server (see mobile/README.md)
	$(MOBILE) start

# ---- Build -------------------------------------------------------------

.PHONY: build build-api build-web docker
build: build-api build-web ## Build the API binary and the web app
build-api: ## Build bin/moulballon
	cd api && CGO_ENABLED=0 go build -trimpath -o ../bin/moulballon ./cmd/moulballon
build-web: ## Build the web app into web/build
	$(WEB) build
docker: ## Build the Docker images
	docker compose build

# ---- Run ---------------------------------------------------------------

.PHONY: up down dev-db dev-api dev-web seed
up: ## Start the whole stack in Docker with demo data
	docker compose up --build
down: ## Stop the Docker stack (keeps the data volumes)
	docker compose down
dev-db: ## Start only PostgreSQL, published on localhost:5432
	$(DEV_COMPOSE) up -d db
dev-api: ## Run the API from source (reads api/.env)
	$(API_ENV) cd api && go run ./cmd/moulballon serve
dev-web: ## Run the web app with hot reload on http://localhost:5173
	$(WEB) dev
seed: ## Load the demo data into the local database
	$(API_ENV) cd api && go run ./cmd/moulballon seed
