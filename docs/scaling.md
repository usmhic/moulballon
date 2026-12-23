# Scaling and hosting

This guide describes how to run Moul Ballon from its first users to a busy
national service, where to host each part, roughly what it costs, and which
extra services are worth adding at each step. [Architecture](architecture.md)
explains how the parts work today; [deployment](deployment.md) has the
step-by-step setup.

The short version: start with one server and Docker Compose. Every part of the
app is already able to run as several copies, so growing is mostly a matter of
moving the database, the photos and the e-mail to managed services and adding
copies of the API and the web app.

## What makes it scale

- **The API and the web app keep no state of their own.** Sessions are signed
  tokens in cookies, refresh tokens and everything else are in PostgreSQL. Any
  copy can answer any request.
- **Background jobs are safe to run in several copies.** Each job claims its
  work in the database (`SKIP LOCKED` or `UPDATE … RETURNING`), so two workers
  never do the same thing twice.
- **The database protects the rules.** An exclusion constraint makes double
  booking impossible even when two copies of the API accept a booking at the
  same instant.
- **Search and "near me" run inside PostgreSQL** (`pg_trgm` and
  `earthdistance` with GiST indexes), so there is no separate search cluster to
  keep in sync.

Three things need care when you run more than one copy:

| Limit                                                                                                                | What to do                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Photos on the local disk (`STORAGE_DRIVER=local`) are only visible to the copy that saved them.                      | Switch to `STORAGE_DRIVER=s3` before adding a second API copy. Try it locally with the `storage` profile.                                                                                                |
| The sign-in rate limit (10 attempts a minute per address) is counted in each API copy's memory.                      | With _n_ copies an address gets up to _n_ × 10 attempts a minute. That is fine for a handful of copies; past that, move the counter to a shared store (see [supporting services](#supporting-services)). |
| Two web requests from the same browser that refresh the session at the same moment on different web copies can race. | Enable sticky sessions (cookie affinity) for the web app on the load balancer. The API does not treat the race as theft, but the losing request can still sign that browser out.                         |

## Stage 1: one server

For launch and the first few thousand players. Everything runs with the
[`docker-compose.yml`](../docker-compose.yml) on one virtual machine, behind a
reverse proxy that handles HTTPS.

```mermaid
flowchart LR
    U[Players and venue owners] -->|HTTPS| P[Caddy or nginx]
    subgraph VM[One virtual machine, Docker Compose]
        P --> W[web]
        P --> A[api + worker]
        W --> A
        A --> D[(PostgreSQL)]
        A --> M[/media volume/]
        B[backup profile] --> D
    end
    A -->|SMTP| E[E-mail provider]
    A -->|webhook| G[Push gateway]
    A <-->|card payments| C[CMI]
```

- **Server:** 2 vCPU and 4 GB of RAM is plenty; the API uses tens of megabytes.
- **HTTPS:** Caddy obtains certificates by itself with a three-line
  `Caddyfile`; nginx works too (see
  [deployment](deployment.md#behind-a-reverse-proxy)).
- **Backups:** start the `backup` profile for a daily `pg_dump`, and copy the
  `backups` volume off the server, for example to object storage.
- **E-mail:** a transactional e-mail provider's free tier covers password
  resets at this size.

## Stage 2: managed and horizontally scaled

When one server is no longer enough, or when downtime starts to matter. The
app does not change; the services around it do.

```mermaid
flowchart LR
    U[Players] -->|HTTPS| CDN[CDN]
    CDN --> LB[Load balancer]
    CDN -->|photos| S3[(Object storage)]
    LB -->|sticky sessions| W1[web] & W2[web]
    W1 & W2 --> A1[api] & A2[api]
    A1 & A2 --> PG[(Managed PostgreSQL)]
    A1 & A2 --> S3
    WK[worker] --> PG
    A1 & A2 -->|SMTP| E[Transactional e-mail]
    WK -->|webhook| G[Push gateway]
```

- Run two or more copies of `web` and of `api` (with `WORKER_ENABLED=false`),
  plus one `moulballon worker`. Any container platform works: a few VMs with
  Compose, Kubernetes, or a managed container service.
- Move PostgreSQL to a managed service with automatic backups and
  point-in-time recovery. It must offer PostgreSQL 18 and the `citext`, `cube`,
  `earthdistance`, `btree_gist` and `pg_trgm` extensions.
- Move photos to object storage (`STORAGE_DRIVER=s3`) and serve them through a
  CDN (`S3_PUBLIC_URL` pointing at the CDN).
- Run migrations once per release (`moulballon migrate up` as a release step)
  rather than with `MIGRATE_ON_START` in every copy.
- Add error tracking and uptime checks (see below).

## Stage 3: when traffic demands it

Only add these when measurements show the need:

- **Database read replicas** for heavy listing pages, once the primary's CPU is
  the bottleneck. The API would need a read-only connection setting first.
- **A shared cache (Valkey or Redis)** for the sign-in rate limit across many
  API copies, and to cache the busiest public listings for a few seconds.
- **Metrics and tracing** (OpenTelemetry to Grafana or a similar service) to
  see slow queries and endpoints.
- **More regions** only if most players are far from the first one.

## New cities and countries

Moul Ballon covers all of Morocco today. Growing it is mostly data, with a
short list of code changes for the first country outside Morocco.

**A new Moroccan city.** The twelve regions and about forty cities are in the
migrations. An administrator opens one from the admin page; it then shows in
every city menu, and venues and games can be created there. A city that is not
in the list is one `INSERT` in a new migration (name in English, French and
Arabic, latitude and longitude).

**What is already ready for another country:**

- Regions carry an ISO 3166-1 country code, and every city in the API has
  `countryCode`.
- Venues and group schedules store a time zone, and the API computes their
  slots from it.
- The interface has four languages and adding one is a short list of files
  (see [development](development.md#translations)).
- Payments go through a `Provider` interface (`api/internal/payments`), with
  CMI and a sandbox behind it.
- Searches by distance work anywhere, and maps use OpenStreetMap data, which
  covers the world.

**What a second country still needs:**

1. **Currency.** Prices are integers in centimes of dirhams and
   `/v1/config` returns `MAD`. Add a currency per country (on `regions` or a
   `countries` table), return it with venues and games, and format money with
   it in `web/src/lib/format.ts`.
2. **Time zones in the web app.** `web/src/lib/format.ts` and
   `web/src/lib/server/forms.ts` show and read times in `Africa/Casablanca`,
   and so do a few messages in `api/internal/api/bookings.go`. Pass the
   venue's or the city's time zone instead.
3. **A payment provider** for that country, as a new `Provider`.
4. **Legal checks:** data protection (law 09-08 and the CNDP in Morocco, GDPR
   in Europe), consumer rules and invoices.

None of this changes the API's routes: each step adds fields, so existing
clients keep working.

## Where each service is hosted

Most players are in Morocco. Western European regions (Paris, Madrid,
Marseille, Frankfurt) are a short network hop away and offer every managed
service listed here; Moroccan data centres can be closer but offer fewer
managed services. Measure the latency from Morocco before you choose.

| Component          | Kind of host                          | Examples                                                   | Why                                                                                       |
| ------------------ | ------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| API, worker, web   | Containers on VMs or a container PaaS | Hetzner Cloud, OVHcloud, Scaleway, DigitalOcean            | Small stateless Go and Node.js containers; any host that runs Docker images works.        |
| PostgreSQL         | Managed PostgreSQL 18                 | Scaleway, OVHcloud, DigitalOcean, AWS RDS (Paris or Spain) | Backups, upgrades and failover handled for you. Check the version and extensions first.   |
| Photos             | S3-compatible object storage          | Cloudflare R2, Scaleway Object Storage, OVHcloud, AWS S3   | Shared by every API copy; R2 charges nothing for downloads.                               |
| CDN and DNS        | CDN in front of web and photos        | Cloudflare, Bunny.net                                      | Serves photos and static files from close to players and absorbs traffic spikes.          |
| E-mail             | Transactional e-mail over SMTP        | Brevo, Mailjet, Amazon SES, Postmark                       | Delivers password resets reliably; the API only needs SMTP settings.                      |
| Push notifications | Your push gateway + FCM and APNs      | A small container next to the API                          | Keeps vendor credentials out of the API; see [push notifications](push-notifications.md). |
| Card payments      | CMI                                   | CMI                                                        | The Moroccan card gateway; see [payments](payments.md).                                   |
| Errors and uptime  | Hosted services                       | Sentry or GlitchTip, Better Stack, UptimeRobot             | Tells you about failures before players do.                                               |

**Personal data.** The app stores players' names, e-mail addresses, phone
numbers and booking history. In Morocco, law 09-08 applies and the CNDP may
need to be notified or asked for authorisation, in particular before storing
data outside Morocco. European players bring GDPR into play as well. Check
these rules with a qualified adviser before you launch; this guide is not legal
advice.

## Rough monthly cost

Estimates for planning only, in euros, as of December 2026. Check each
provider's current prices before deciding.

| Stage              | What you pay for                                                                            | Rough monthly cost |
| ------------------ | ------------------------------------------------------------------------------------------- | ------------------ |
| 1: one server      | One VM (2 vCPU, 4 GB), off-site backup storage, a domain; free tiers for e-mail and CDN     | 5 to 30            |
| 2: managed, scaled | 2 to 4 small VMs or containers, managed PostgreSQL, a load balancer, object storage, e-mail | 60 to 250          |
| 3: high traffic    | Larger managed database with a replica, more app copies, cache, monitoring                  | 300 and up         |

Card payment fees from CMI are charged per transaction and are not included.

## Supporting services

Each service below was considered for Moul Ballon. "Added" ones ship as
optional Compose profiles, off by default:

```sh
docker compose --profile storage --profile mail --profile backup up
```

| Service                                 | Decision   | Why                                                                                                                                                                                                                                                        |
| --------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Object storage (SeaweedFS)              | Added      | Local disk is the one thing that stops a second API copy. Profile `storage` runs an S3-compatible store and creates the bucket, so the `s3` driver can be tried locally; the settings are [below](#trying-the-optional-services).                          |
| Mail catcher (Mailpit)                  | Added      | Password resets can be read in a web inbox on <http://localhost:8025> instead of the log. Profile `mail`, with `SMTP_HOST=mailpit` and `SMTP_PORT=1025`.                                                                                                   |
| Database backups                        | Added      | Profile `backup` writes a `pg_dump` every day to the `backups` volume and keeps `BACKUP_KEEP_DAYS` days (7 by default). Copy the volume off the server.                                                                                                    |
| Message queue (RabbitMQ)                | Not needed | Background work already uses a queue in PostgreSQL that is safe with several workers and survives restarts. A broker would add a service to run and back up without removing a limit. Reconsider for thousands of jobs a second, or to feed other systems. |
| Cache (Valkey or Redis)                 | Later      | Nothing needs it with a few API copies. Trigger: more than about five API copies (the sign-in limit becomes too loose) or listing pages that dominate database load.                                                                                       |
| Search engine (Meilisearch, OpenSearch) | Not needed | Venue and game search are small, filtered queries that PostgreSQL answers with `pg_trgm` and `earthdistance` indexes. Reconsider if free-text search across many cities becomes a main feature.                                                            |
| Real-time updates (WebSockets)          | Not needed | Pages refresh their data on navigation and notifications arrive by push. Reconsider for live match scores or chat.                                                                                                                                         |
| Error tracking                          | Later      | Shared convention: a `SENTRY_DSN` setting that works with Sentry or GlitchTip, off when empty. Not wired in yet; the structured JSON logs are the first step.                                                                                              |
| Metrics and tracing                     | Later      | Trigger: Stage 2, when you need to see which endpoint or query is slow across copies. OpenTelemetry keeps the choice of backend open.                                                                                                                      |
| CDN                                     | At Stage 2 | Put it in front of the web app and the photo bucket; no code change, only `S3_PUBLIC_URL`.                                                                                                                                                                 |
| Kubernetes                              | Optional   | The containers are ready for it, but a few VMs with Compose or a managed container service are simpler until there are many services or teams.                                                                                                             |

### Trying the optional services

1. Put these settings in `.env`. The bundled store accepts any key and secret:

   ```sh
   # storage profile
   STORAGE_DRIVER=s3
   S3_ENDPOINT=storage:8333
   S3_BUCKET=moulballon
   S3_ACCESS_KEY=local-storage-key
   S3_SECRET_KEY=local-storage-secret
   S3_USE_SSL=false
   S3_PUBLIC_URL=http://localhost:8333/moulballon
   # mail profile
   SMTP_HOST=mailpit
   SMTP_PORT=1025
   ```

2. Start the stack with the profiles you want:

   ```sh
   docker compose --profile storage --profile mail --profile backup up --build
   ```

3. Sign in, open Settings and upload a profile photo: its address now starts with
   `http://localhost:8333/moulballon/`. Ask for a password reset and read the
   mail on <http://localhost:8025>. List the backups with
   `docker compose exec backup ls /backups`.
