# Payments

Players pay for a pitch booking in one of two ways:

- **Cash at the venue.** Always available. The booking is confirmed at once and
  the owner marks it as paid or as a no-show from their dashboard.
- **Online by card.** Available when `PAYMENT_PROVIDER` is `cmi` or `sandbox`.
  The booking is `pending_payment` and holds the slot for 15 minutes while the
  player pays. If the payment does not succeed in time, the worker frees the
  slot.

## How an online payment works

1. The player books with `"paymentMethod": "online"`. The API creates the
   booking and a payment.
2. `POST /v1/bookings/{id}/checkout` returns a signed link to
   `/v1/payments/checkout/{id}` on the API, valid until the 15 minutes run
   out. The web app
   sends the player there.
3. That page posts a signed form to the provider's payment page. The player
   enters their card there; card details never reach Moul Ballon.
4. The provider calls the API back (`/v1/payments/cmi/callback`) with the
   result. The API checks the signature, confirms or fails the booking, and
   tells the provider whether to capture the amount. A payment that arrives
   just after the 15 minutes still confirms the booking if the slot is free;
   if someone else has booked it meanwhile, the API tells the provider not to
   capture, so the player is not charged.
5. The provider sends the player back to the booking in the web app
   (`WEB_URL/bookings/{id}?payment=success` or `failed`), or to the mobile app when
   the payment started there (`moulballon://bookings/{id}`, through
   `/v1/payments/return/{id}`).

A booking is only confirmed by the signed callback in step 4, never by the
player's return in step 5, so a player cannot fake a payment by opening the
return link.

## CMI

[CMI](https://www.cmi.co.ma) (Centre Monétique Interbancaire) is the card
gateway most Moroccan merchants use. Moul Ballon uses its hosted 3D Secure page
(`3D_PAY_HOSTING`) with the `ver3` hash and pre-authorisation: the amount is
reserved when the player pays and captured when the API accepts the callback.

To go live:

1. Sign a merchant contract with CMI (through your bank) and get a client ID,
   a store key and the production gateway URL.
2. Set `PAYMENT_PROVIDER=cmi`, `CMI_CLIENT_ID`, `CMI_STORE_KEY` and
   `CMI_GATEWAY_URL`. Keep the store key secret: anyone who has it can forge
   callbacks.
3. Make sure `PUBLIC_URL` is the API's public HTTPS address, reachable by CMI
   for the callback, and `WEB_URL` is the web app's.
4. Test with CMI's test gateway (the default `CMI_GATEWAY_URL`) and test cards
   before switching to production.

Amounts are sent in dirhams (currency code 504), and the payment page opens in
the player's language (French, English or Arabic; CMI has no Spanish page,
so Spanish speakers get French).

## Sandbox

`PAYMENT_PROVIDER=sandbox` replaces the card page with a page on the API that
has two buttons, approve and decline. It goes through the same signed links and
callback as CMI, so the whole flow can be tested without a merchant account.
The Docker Compose stack uses it by default. The API refuses to start with the
sandbox when `APP_ENV=production`.

## Refunds

Moul Ballon does not refund cards automatically. A booking that was paid online
and then cancelled shows up as a refund due on the first page of the admin
panel. Refund it from your CMI merchant back office, then mark it as refunded in
the panel, which takes it off the list and records who did it. Check the back
office too if a callback failed to reach the API (for example during an
outage): the player may have paid for a booking that then expired.
