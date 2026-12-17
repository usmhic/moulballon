# API

The web app is one client of a public REST API, and anything it does, other
clients can do too. The contract is
[`api/openapi/openapi.yaml`](../api/openapi/openapi.yaml) (OpenAPI 3.1); a
running API also serves it at `/openapi.yaml`. Open it in any OpenAPI viewer,
or generate a client from it. The [API client example](../examples/api-client/)
walks through the main calls.

All routes are under `/v1`. Breaking changes would go to a new version prefix.

## Requests

- Send and receive JSON (`Content-Type: application/json`), except photo
  uploads, which are `multipart/form-data` with one `file` field (JPEG, PNG or
  WebP, up to 5 MB).
- Times are RFC 3339 in UTC, e.g. `2026-07-01T19:00:00Z`. Venues are in
  Morocco, so convert to `Africa/Casablanca` to show local times. Dates without
  a time (`?date=2026-07-01`) are local to the venue.
- Money is an integer number of cents of Moroccan dirham (`priceCents: 35000`
  is 350.00 MAD).

## Signing in

```http
POST /v1/auth/login
{"email": "yassine@moulballon.test", "password": "demo-password"}
```

answers `{"accessToken", "refreshToken", "expiresAt", "user"}`. Send the access
token as `Authorization: Bearer <accessToken>`. It expires after 15 minutes;
exchange the refresh token for a new pair with `POST /v1/auth/refresh`. Each
refresh token works once: using an old one again signs that session out on
every device, which protects against stolen tokens. `POST /v1/auth/logout`
ends the session.

Sign-up, sign-in, refresh and password reset are rate limited: 10 requests at
once per client address, then 10 a minute. Over the limit, the API answers
`429` with a `Retry-After` header.

## Errors

Every error has the same shape:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Some fields are invalid.",
    "fields": { "email": "invalid", "password": "too_short" }
  }
}
```

`code` is stable and meant for programs; `message` is a short English
explanation for developers. Clients show their own translated text for each
code, as the web app does. `fields` appears on validation errors and maps each field
to `required`, `invalid`, `too_short`, `too_long` or `out_of_range`. The
OpenAPI file lists the codes each route can return.

## Lists

Lists that can grow take `limit` (1 to 100, default 20) and `offset`, and
answer `{"items": [...], "nextOffset": 20}`. `nextOffset` is `null` on the last
page.

## Roles

- **Players** browse, join and organise games, book pitches, and manage groups
  they belong to.
- **Owners** also manage their venues (`/v1/owner/...` and the venue routes).
  Players become owners from their settings, or by signing up with
  `"role": "owner"`. New venues start as drafts and are published by their
  owner.
- **Admins** can change the status of any venue (for example suspend it) and
  open cities (`/v1/admin/...`). The API cannot create an admin: promote an
  account in the database with
  `UPDATE users SET role = 'admin' WHERE email = '...'`.

## Health

`GET /healthz` answers `200` while the process runs (liveness), and
`GET /readyz` answers `200` only when the database is reachable (readiness).
