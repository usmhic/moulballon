# API client example

A single script, [`client.mjs`](client.mjs), that walks through the Moul Ballon
REST API with nothing but `fetch`. It:

1. reads public data: cities, upcoming games and a venue with its pitches;
2. signs up a new player with a fictional `@example.com` address;
3. registers a device for push notifications;
4. books tomorrow's first free slot on a pitch, paying cash on site, and cancels it;
5. signs in as a demo player and sends the new player a connection request,
   which creates a notification and a push to the registered device.

The full contract is in [`api/openapi/openapi.yaml`](../../api/openapi/openapi.yaml).
For a typed client, generate types from it (the web app uses
[openapi-typescript](https://openapi-ts.dev) and `openapi-fetch`).

## Run it

You need Node.js 22 or later and the stack running with demo data:

```sh
docker compose up --build -d    # from the repository root
node examples/api-client/client.mjs
```

The demo accounts only exist when the API runs with `APP_ENV=development` or
`test`; the API refuses to load demo data in production.

## Settings

| Variable        | Default                   | Meaning                                      |
| --------------- | ------------------------- | -------------------------------------------- |
| `API_URL`       | `http://localhost:8080`   | Base URL of the API                          |
| `DEMO_EMAIL`    | `yassine@moulballon.test` | Demo player who sends the connection request |
| `DEMO_PASSWORD` | `demo-password`           | Password of the demo accounts                |
| `CITY`          | `casablanca`              | City to browse and sign up in                |

Each run creates a new player. Sign-up and sign-in are rate limited per
address (10 at once, then 10 a minute). When the API answers `429`, the script
waits as long as the `Retry-After` header says, then tries once more.
