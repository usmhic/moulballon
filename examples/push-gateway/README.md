# Push gateway example

The API does not talk to FCM, APNs or Web Push itself. With
`PUSH_DRIVER=webhook`, it POSTs every notification that has registered devices
to a gateway you run, and the gateway sends it on. This is a minimal gateway in
Go with no dependencies. It checks each request's signature and logs one line
per device; replace `Logger.Deliver` in [`main.go`](main.go) with calls to your
push provider.

## The webhook

`POST` to `PUSH_WEBHOOK_URL` with a JSON body:

```json
{
  "notificationId": "01a285d2-a047-7998-adc4-f124033cd100",
  "userId": "01a285d2-9ff0-7f27-b4df-f89eb9d9bf53",
  "kind": "connection.requested",
  "locale": "en",
  "data": { "userId": "…", "userName": "Yassine El Amrani", "connectionId": "…" },
  "devices": [{ "platform": "web", "token": "example-device-…" }]
}
```

- `kind` is one of the notification kinds in
  [`api/internal/domain/enums.go`](../../api/internal/domain/enums.go), and
  `data` holds the details for that kind. Use `locale` (`fr`, `en` or `ar`) to
  pick the language of the text you show.
- When `PUSH_WEBHOOK_SECRET` is set, the API adds
  `X-Moulballon-Signature: sha256=<hex>`, the HMAC-SHA256 of the raw body with
  that secret. Recompute it and compare in constant time before trusting the
  body, as `Verify` does.
- Answer with a 2xx status once the notification is handed over. The API sends
  each notification once and only logs a warning on another status or after 10
  seconds without an answer, so queue and retry inside the gateway if you need
  stronger delivery.

## Run it

With the rest of the stack, from the repository root:

```sh
docker compose -f docker-compose.yml -f examples/push-gateway/compose.yaml up --build
```

The overlay starts the gateway and sets the API's `PUSH_DRIVER`,
`PUSH_WEBHOOK_URL` and `PUSH_WEBHOOK_SECRET`. Then trigger a notification, for
example with the [API client example](../api-client/), and watch
`docker compose logs -f push-gateway`.

On its own (Go 1.27):

```sh
cd examples/push-gateway
PUSH_WEBHOOK_SECRET=example-only-push-secret go run .
go test ./...
```

| Variable              | Default | Meaning                                                           |
| --------------------- | ------- | ----------------------------------------------------------------- |
| `ADDR`                | `:9000` | Listen address                                                    |
| `PUSH_WEBHOOK_SECRET` | empty   | Shared secret; empty accepts unsigned requests (development only) |
