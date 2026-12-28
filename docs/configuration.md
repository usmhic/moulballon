# Configuration

Both apps read their settings from environment variables. Empty values count as
unset. With Docker Compose, put overrides in a `.env` file at the repository
root (see [`.env.example`](../.env.example)); for local development, use
[`api/.env.example`](../api/.env.example) and
[`web/.env.example`](../web/.env.example). Those files hold only what you are
likely to set; every other variable has a default and is listed here.

The API checks its settings on start and exits with a list of every problem it
found, for example a missing `JWT_SECRET` in production.

## API

### General

| Variable           | Default                 | Meaning                                                                                                                                                                         |
| ------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_ENV`          | `development`           | `development`, `test` or `production`. Production requires `JWT_SECRET`, refuses the sandbox payment provider and refuses to load demo data.                                    |
| `HTTP_ADDR`        | `:8080`                 | Address the API listens on.                                                                                                                                                     |
| `DATABASE_URL`     | local database          | PostgreSQL 18 connection URL, e.g. `postgres://user:pass@host:5432/moulballon?sslmode=require`. The default points at the development database on localhost.                    |
| `PUBLIC_URL`       | `http://localhost:8080` | Address browsers use to reach the API. Photo links and payment callbacks are built from it.                                                                                     |
| `WEB_URL`          | `http://localhost:5173` | Address of the web app. Links in e-mails and the pages players return to after paying are built from it.                                                                        |
| `CORS_ORIGINS`     | none                    | Comma-separated origins allowed to call the API from a browser. The web app calls the API from its server, so it needs none; set it only for other browser clients.             |
| `TRUST_PROXY`      | `false`                 | Take the client address from the first `X-Forwarded-For` entry. Turn it on only when every request reaches the API through the web app or a proxy that sets this header itself. |
| `MIGRATE_ON_START` | `false`                 | Apply pending database migrations before serving. Otherwise run `moulballon migrate up`.                                                                                        |
| `WORKER_ENABLED`   | `true`                  | Run the background jobs inside `moulballon serve`. Turn it off when you run `moulballon worker` separately.                                                                     |
| `LOG_LEVEL`        | `info`                  | `debug`, `info`, `warn` or `error`.                                                                                                                                             |
| `LOG_FORMAT`       | `text`                  | `text` or `json`. The Docker image sets `json`.                                                                                                                                 |

### Sign-in

| Variable            | Default            | Meaning                                                                                                                                               |
| ------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`        | development secret | Key that signs access tokens; at least 32 bytes. Required in production; generate one with `openssl rand -base64 48`. Changing it signs everyone out. |
| `ACCESS_TOKEN_TTL`  | `15m`              | Lifetime of an access token (Go duration).                                                                                                            |
| `REFRESH_TOKEN_TTL` | `720h`             | Lifetime of a refresh token (30 days). Must be longer than `ACCESS_TOKEN_TTL`.                                                                        |

### Photo storage

| Variable            | Default         | Meaning                                                                                                             |
| ------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| `STORAGE_DRIVER`    | `local`         | `local` keeps files on disk and serves them under `/media/`; `s3` uses any S3-compatible store.                     |
| `STORAGE_LOCAL_DIR` | `./data/media`  | Folder for the `local` driver. The Docker image uses `/data/media`, a volume.                                       |
| `S3_ENDPOINT`       |                 | Host and port of the store, e.g. `s3.eu-west-3.amazonaws.com` or `minio:9000`. Required with `s3`.                  |
| `S3_REGION`         | `us-east-1`     | Region of the bucket.                                                                                               |
| `S3_BUCKET`         |                 | Bucket name. Required with `s3`.                                                                                    |
| `S3_ACCESS_KEY`     |                 | Access key.                                                                                                         |
| `S3_SECRET_KEY`     |                 | Secret key.                                                                                                         |
| `S3_USE_SSL`        | `true`          | Connect to the store over HTTPS.                                                                                    |
| `S3_PUBLIC_URL`     | endpoint/bucket | Public base URL of the bucket (or a CDN in front of it) used in photo links. The objects must be publicly readable. |

### E-mail

E-mail is only used for password resets. Without `SMTP_HOST`, the API writes
each e-mail to its log instead of sending it.

| Variable        | Default                                   | Meaning                                                                             |
| --------------- | ----------------------------------------- | ----------------------------------------------------------------------------------- |
| `SMTP_HOST`     |                                           | SMTP server.                                                                        |
| `SMTP_PORT`     | `587`                                     | Port. STARTTLS is used when the server offers it; port 465 uses TLS from the start. |
| `SMTP_USERNAME` |                                           | User name, if the server needs one.                                                 |
| `SMTP_PASSWORD` |                                           | Password.                                                                           |
| `SMTP_FROM`     | `Moul Ballon <no-reply@moulballon.local>` | Sender of the e-mails.                                                              |

### Payments

See [payments](payments.md).

| Variable           | Default                                       | Meaning                                                                                           |
| ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `PAYMENT_PROVIDER` | `none`                                        | `none` (cash at the venue only), `sandbox` (simulated card payments, not in production) or `cmi`. |
| `CMI_CLIENT_ID`    |                                               | Merchant ID from CMI. Required with `cmi`.                                                        |
| `CMI_STORE_KEY`    |                                               | Store key from CMI, used to sign requests and check callbacks. Required with `cmi`.               |
| `CMI_GATEWAY_URL`  | `https://testpayment.cmi.co.ma/fim/est3Dgate` | Payment page. The default is CMI's test gateway; use the production URL CMI gives you to go live. |

### Push notifications

See [push notifications](push-notifications.md).

| Variable              | Default | Meaning                                                                                         |
| --------------------- | ------- | ----------------------------------------------------------------------------------------------- |
| `PUSH_DRIVER`         | `log`   | `log` only logs pushes; `webhook` sends them to your push gateway.                              |
| `PUSH_WEBHOOK_URL`    |         | Gateway URL. Required with `webhook`.                                                           |
| `PUSH_WEBHOOK_SECRET` |         | Shared secret that signs each request. Recommended whenever the gateway is reachable by others. |

## Web app

| Variable                      | Default                                        | Meaning                                                                                                                                              |
| ----------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `API_URL`                     | `http://localhost:8080`                        | Where the web server reaches the API. Inside Compose it is `http://api:8080`.                                                                        |
| `ORIGIN`                      |                                                | Public address of the web app, e.g. `https://moulballon.example`. Required in production so that forms are accepted.                                 |
| `COOKIE_SECURE`               | `true` when `ORIGIN` starts with `https://`    | Send the session cookies only over HTTPS.                                                                                                            |
| `MAP_STYLE_URL`               | `https://tiles.openfreemap.org/styles/liberty` | MapLibre style for the maps. Any MapLibre-compatible style works.                                                                                    |
| `SOURCE_URL`                  |                                                | Link to the source code shown on the About page. Empty hides it.                                                                                     |
| `PORT`                        | `3000`                                         | Port of `node build`.                                                                                                                                |
| `HOST`                        | `0.0.0.0`                                      | Interface of `node build`.                                                                                                                           |
| `BODY_SIZE_LIMIT`             | `512K`, `10M` in the Docker image              | Largest request body. Photos can be up to 5 MB, so keep it above that.                                                                               |
| `ADDRESS_HEADER`, `XFF_DEPTH` |                                                | Behind a reverse proxy, where to read the visitor's address, e.g. `X-Forwarded-For` and `1`. See [deployment](deployment.md#behind-a-reverse-proxy). |

`PORT`, `HOST`, `ORIGIN`, `BODY_SIZE_LIMIT`, `ADDRESS_HEADER` and `XFF_DEPTH`
come from SvelteKit's Node adapter; its
[documentation](https://svelte.dev/docs/kit/adapter-node#Environment-variables)
lists a few more.

## Docker Compose

`docker-compose.yml` reads a `.env` file next to it; any variable below
can go in it. It passes the API variables above through, except
`HTTP_ADDR`, `STORAGE_LOCAL_DIR`, `WORKER_ENABLED`, `ACCESS_TOKEN_TTL` and
`REFRESH_TOKEN_TTL`, which keep their defaults, and `TRUST_PROXY` and
`MIGRATE_ON_START`, which it sets to `true`. It passes `MAP_STYLE_URL`,
`SOURCE_URL` and `ADDRESS_HEADER` to the web app, sets the web app's `ORIGIN` to
`WEB_URL`, and adds these:

| Variable                 | Default                                        | Meaning                                                                 |
| ------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`      | `local-dev-password`                           | Password of the bundled database.                                       |
| `WEB_PORT`               | `3000`                                         | Port of the web app on this machine; `127.0.0.1:3000` keeps it private. |
| `API_PORT`               | `8080`                                         | Port of the API on this machine; `127.0.0.1:8080` keeps it private.     |
| `POSTGRES_PORT`          | `5432`                                         | Port of the database, only with `docker-compose.dev.yml`.               |
| `API_IMAGE`, `WEB_IMAGE` | `moulballon-api:local`, `moulballon-web:local` | Images to build or run, e.g. a published `ghcr.io` image.               |
| `MOULBALLON_VERSION`     | `local`                                        | Version printed by `moulballon version` in the built image.             |
| `STORAGE_PORT`           | `8333`                                         | Port of the `storage` profile's S3 endpoint.                            |
| `MAILPIT_PORT`           | `8025`                                         | Port of the `mail` profile's web inbox, on 127.0.0.1.                   |
| `BACKUP_KEEP_DAYS`       | `7`                                            | Days of daily dumps the `backup` profile keeps.                         |

The optional profiles (`storage`, `mail`, `backup`) are described in
[scaling](scaling.md#supporting-services), and `https` in
[deployment](deployment.md#https).
