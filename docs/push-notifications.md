# Push notifications

Every notification is saved in the database and shown in the app's
notification list. To also reach players' phones, the API can send each
notification to a **push gateway** that you run. The gateway holds the
credentials of the push services (Firebase Cloud Messaging, Apple Push
Notification service, Web Push or [ntfy](https://ntfy.sh)) and sends the
message to each device. This keeps vendor SDKs and their keys out of the API.

## Set it up

1. A client registers the device's push token after the player signs in:

   ```http
   POST /v1/me/devices
   Authorization: Bearer <accessToken>

   {"platform": "android", "token": "<token from FCM, APNs or Web Push>"}
   ```

   `platform` is `ios`, `android` or `web`. `DELETE /v1/me/devices` with the
   same body removes it, for example when the player signs out.

2. Run a gateway, starting from the
   [push gateway example](../examples/push-gateway/).
3. Configure the API:

   ```sh
   PUSH_DRIVER=webhook
   PUSH_WEBHOOK_URL=https://push.internal.example/push
   PUSH_WEBHOOK_SECRET=<a long random string, e.g. openssl rand -hex 32>
   ```

With the default `PUSH_DRIVER=log`, pushes are only written to the API log.

## The webhook

The worker sends notifications every 5 seconds. For each notification whose
recipient has at least one device, it POSTs JSON to `PUSH_WEBHOOK_URL`:

```json
{
  "notificationId": "01a285d2-a047-7998-adc4-f124033cd100",
  "userId": "01a285d2-9ff0-7f27-b4df-f89eb9d9bf53",
  "kind": "game.joined",
  "locale": "fr",
  "data": { "gameId": "…", "title": "Match du soir", "userName": "Salma" },
  "devices": [{ "platform": "android", "token": "…" }]
}
```

- `locale` is the recipient's language (`fr`, `en`, `ar` or `es`). The gateway
  writes the text, so it can match the app's wording in that language.
- `kind` says what happened and `data` holds the details for it:

| Kind                   | Sent to                             |
| ---------------------- | ----------------------------------- |
| `booking.created`      | the venue owner                     |
| `booking.confirmed`    | the player who booked               |
| `booking.cancelled`    | the other party                     |
| `game.joined`          | the organiser                       |
| `game.left`            | the organiser                       |
| `game.invited`         | the invited player                  |
| `game.promoted`        | a player moved off the waiting list |
| `game.cancelled`       | the players of the game             |
| `game.reminder`        | the players, 2 hours before         |
| `group.invited`        | the invited player                  |
| `group.joined`         | the group's admins                  |
| `group.game_scheduled` | the group's members                 |
| `connection.requested` | the player asked to connect         |
| `connection.accepted`  | the player who asked                |
| `endorsement.received` | the endorsed player                 |

Answer with any `2xx` status once the notification is handed over. Each
notification is sent once: if the gateway answers with another status, or not
within 10 seconds, the API logs a `push failed` warning and moves on. The
notification is still in the player's list in the app, so a gateway that needs
stronger delivery should queue requests itself and retry the push services.

## Signature

When `PUSH_WEBHOOK_SECRET` is set, each request carries

```text
X-Moulballon-Signature: sha256=<hex>
```

where `<hex>` is the HMAC-SHA256 of the raw request body, keyed with the
secret. The gateway should compute the same value over the body it received,
compare the two in constant time, and reject the request when they differ.
Without the check, anyone who can reach the gateway could send notifications
to your players. The example gateway shows how, in `Verify` in
[`main.go`](../examples/push-gateway/main.go).
