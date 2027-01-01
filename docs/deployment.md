# Deployment

Moul Ballon runs as two containers next to a PostgreSQL 18 database:

- **api**: the Go server. It also runs the background jobs unless you start a
  separate worker.
- **web**: the SvelteKit server that renders the site and talks to the API.

Both must be reachable from the internet. Players' browsers load the site from
the web app, and also reach the API directly for venue photos, card payment
pages and the payment provider's callbacks.

## Images

Two images are published to the GitHub Container Registry:

| Image                           | What it runs                               |
| ------------------------------- | ------------------------------------------ |
| `ghcr.io/usmhic/moulballon-api` | The API, the background worker and the CLI |
| `ghcr.io/usmhic/moulballon-web` | The web app                                |

| Tag            | Published when           | Platforms    |
| -------------- | ------------------------ | ------------ |
| `1.2.3`, `1.2` | the version tag `v1.2.3` | amd64, arm64 |
| `latest`       | the newest version tag   | amd64, arm64 |
| `main`         | each merge into `main`   | amd64        |
| `sha-<commit>` | either of the above      | as above     |

Pin a full version such as `1.2.3` in production, and move to a new one on
purpose. `main` follows the latest merged code and suits a staging server.

No version has been released yet. Until the first one, use `main` on a test server
and `sha-<commit>` on a real one: it never moves. Each run of the **Docker images**
workflow on GitHub lists the tags it published.

GitHub keeps new images private. To let any server download them, the owner of
the repository opens each image under **Packages** and sets **Package settings →
Change visibility → Public**. Otherwise, run `docker login ghcr.io` on the server
first, or build the images there.

Both images run as an unprivileged user, have a health check and carry the
standard `org.opencontainers.image.*` labels (title, description, source,
version, revision). Their compile steps run on the build machine's own
platform, so arm64 images build without slow emulation.

To build them yourself, run `make docker` or `docker compose build`.

## With Docker Compose

The [`docker-compose.yml`](../docker-compose.yml) at the root is a complete
stack and a good starting point for a single server.

1. Copy `.env.example` to `.env` and change at least:
   - `POSTGRES_PASSWORD` and `JWT_SECRET`, to long random values
     (`openssl rand -hex 32`).
   - `APP_ENV=production`.
   - `PAYMENT_PROVIDER`, to `none` or `cmi`: production refuses `sandbox`.
   - `PUBLIC_URL` and `WEB_URL`, to the public addresses of the API and the
     site, e.g. `https://api.example.com` and `https://example.com`.
   - The CMI, mail and push settings you need. See
     [configuration](configuration.md).
2. Point `API_IMAGE` and `WEB_IMAGE` at the published images, or build them on
   the server.
3. Start it:

   ```sh
   docker compose up -d db api web
   ```

4. Give it HTTPS, as the next section shows.

Leave out the `seed` service in production: it loads demo accounts with a
public password, and refuses to run when `APP_ENV=production` anyway.

The database port is not published. Only `docker-compose.dev.yml` publishes
it, on `127.0.0.1`, for local development.

## HTTPS

The phone app sends passwords and tokens to the API, so an app built for players
refuses any address that does not start with `https://`. The `https` profile
puts [Caddy](https://caddyserver.com) in front of the website and the API; it
gets the certificates and renews them by itself.

1. Point two DNS names at the server, one for the site and one for the API, and
   open ports 80 and 443.
2. In `.env`, set the two addresses, keep the services themselves private, and
   tell the web app where Caddy writes the visitor's address:

   ```sh
   WEB_URL=https://example.com
   PUBLIC_URL=https://api.example.com
   WEB_PORT=127.0.0.1:3000
   API_PORT=127.0.0.1:8080
   ADDRESS_HEADER=X-Forwarded-For
   ```

   Without the two ports lines, the API would also answer unencrypted on port
   8080, and visitors there could get around the sign-in limit.

3. Start everything:

   ```sh
   docker compose --profile https up -d db api web proxy
   ```

`https://api.example.com/healthz` answers from a phone's browser when it works.
To use a proxy of your own, see
[behind a reverse proxy](#behind-a-reverse-proxy).

## The first admin

Sign up on the website, then make that account an admin:

```sh
docker compose exec api moulballon admin you@example.com
```

The admin panel is at `/admin` on the website; everyone else gets a "not found"
page there. Admins name other admins from the panel, under **Accounts**.
[Running the platform](administration.md) explains each page.

## Updating

1. Read the [changelog](../CHANGELOG.md) for new settings.
2. Back up the database, as [below](#backups).
3. Get the new version: change the tags in `API_IMAGE` and `WEB_IMAGE` and run
   `docker compose pull api web`, or, when you build on the server, `git pull` and
   `docker compose build api web`.
4. Run the command you started it with, such as
   `docker compose --profile https up -d db api web proxy`. With
   `MIGRATE_ON_START=true`, the API updates the database before it answers.
5. Check `/readyz` on the API and `/healthz` on the website.

If something is wrong, put the previous tags back and start again. When the new
version changed the database, restore the backup too: migrations only go forward.

## What a push to `main` publishes

| What              | Workflow            | When                                                                    |
| ----------------- | ------------------- | ----------------------------------------------------------------------- |
| Project website   | `pages.yml`         | the documentation or `docs/site` changed                                |
| Docker images     | `docker.yml`        | every push; a version tag `vX.Y.Z` publishes a release's images         |
| Phone app, tested | `mobile-native.yml` | the app changed: built and walked through on both systems, not released |

Each can also be started by hand: **Actions**, the workflow, **Run workflow**. Nothing
updates a server by itself: that is the step above, when you choose.

## Database and migrations

Migrations are embedded in the API binary. Either set `MIGRATE_ON_START=true`
(the compose file does), or run them yourself before starting a new version:

```sh
docker compose run --rm api migrate up
docker compose run --rm api migrate status
```

Migrations only move forward between releases. `migrate down` exists for
development; read the migration before using it on real data.

The database needs the `citext`, `cube`, `earthdistance`, `btree_gist` and
`pg_trgm` extensions. The first migration creates them, so the database user
needs permission to do so the first time, or an administrator creates them
beforehand. Managed PostgreSQL services usually offer all five.

## Health checks

| Path       | Service | Meaning                                                   |
| ---------- | ------- | --------------------------------------------------------- |
| `/healthz` | api     | The process is up. Use it for liveness.                   |
| `/readyz`  | api     | The process can reach the database. Use it for readiness. |
| `/healthz` | web     | The web server is up.                                     |

The images' own `HEALTHCHECK` uses `/healthz`. The API stops gracefully on
`SIGTERM`, finishing requests in flight.

## Behind a reverse proxy

Put a reverse proxy such as nginx, Caddy or Traefik in front of both services
to terminate HTTPS. Three things need care.

**Upload size.** Venue photos and avatars can be up to 5 MB. Allow at least
10 MB request bodies on both hosts (`client_max_body_size 10m;` in nginx). The
web image already sets `BODY_SIZE_LIMIT=10M` for the same reason.

**Visitor addresses on the web app.** The web app needs the visitor's address
to pass it on to the API, which uses it to limit sign-in attempts. Behind one
proxy that appends to `X-Forwarded-For`, set on the web service:

```sh
ADDRESS_HEADER=X-Forwarded-For
XFF_DEPTH=1
```

**Visitor addresses on the API.** With `TRUST_PROXY=true`, the API takes the
first `X-Forwarded-For` entry as the visitor's address. That entry must come
from your own servers, never from the visitor, or anyone could pick their own
address and get around the sign-in limit. The web app replaces the header on
the requests it sends. For requests that come straight from the internet, make
the proxy replace it too, rather than append to it:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    client_max_body_size 10m;
}
```

If the API is reachable without going through such a proxy, leave
`TRUST_PROXY` off. The sign-in limit then counts all visitors of the web app
together, which is safe but stricter.

## Media storage

By default, uploaded photos are stored on disk at `STORAGE_LOCAL_DIR` (the
`media` volume in compose) and served by the API under `/media/`. This needs a
single API instance and a backed-up volume.

For several instances, or to serve photos from a CDN, set `STORAGE_DRIVER=s3`
with any S3-compatible store (AWS S3, Cloudflare R2, MinIO, …) and a publicly
readable bucket. See [configuration](configuration.md#photo-storage).

## Running the worker separately

The API runs the background jobs (payment expiry, reminders, pushes, …) in the
same process by default. The jobs are written so that several instances can
run them at once without doing the same work twice. To keep them apart from web traffic,
set `WORKER_ENABLED=false` on the API and run one more container with the same
image and settings:

```sh
moulballon worker
```

## Backups

Back up the database regularly, and the media volume or bucket. On a single
server, the `backup` profile writes a compressed dump every day to the
`backups` volume and keeps the last `BACKUP_KEEP_DAYS` days (7 by default):

```sh
docker compose --profile backup up -d backup
docker compose exec backup ls /backups
```

Copy the dumps off the server, for example to object storage. To take one by
hand instead:
`docker compose exec db pg_dump -U moulballon -Fc moulballon > moulballon.dump`.

Restore a dump with `pg_restore` into a database of the same major PostgreSQL
version; `--clean` replaces what is there, so stop the API first:

```sh
docker compose exec -T db pg_restore -U moulballon -d moulballon --clean --if-exists < moulballon.dump
```

Managed PostgreSQL services make their own backups; see
[scaling](scaling.md).

## Phone app

The app in [`mobile/`](../mobile/README.md) is built for the stores separately:

1. Set `EXPO_PUBLIC_API_URL` (the API's public address) and
   `EXPO_PUBLIC_WEB_URL` (the website's). They are fixed at build time. The app
   closes at once when the API's address is not `https://`: see [HTTPS](#https).
2. Change `ios.bundleIdentifier`, `android.package` and the name in
   `mobile/app.json` if you publish your own version.
3. Build and submit with [EAS](https://docs.expo.dev/build/introduction/)
   (`eas build --platform all`, then `eas submit`), or with
   `pnpm --dir mobile exec expo prebuild` and Xcode or Gradle. You need your own
   Apple and Google developer accounts.

`PUBLIC_URL` must be reachable from phones: card payments open there.

## Before going live

- `APP_ENV=production`. This refuses the sandbox payment provider and the demo
  seed.
- Strong `JWT_SECRET` and database password, kept out of the repository.
- HTTPS on both hosts, with `PUBLIC_URL`, `WEB_URL` and the web app's `ORIGIN`
  set to the `https://` addresses.
- Real SMTP settings, so password reset mails reach players.
- `PAYMENT_PROVIDER=none` (cash at the venue), or `cmi` with your merchant settings. See
  [payments](payments.md).
- Map tiles: the default style uses [OpenFreeMap](https://openfreemap.org).
  Set `MAP_STYLE_URL` to use another provider.
