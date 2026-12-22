# 1. Kick-off

Time to get the app running and play with it like a real player would.

## Start the stack

From the root of your clone:

```sh
docker compose up --build
```

The first build takes a few minutes. Compose starts four things: PostgreSQL,
the API on port 8080, a one-off `seed` job that loads demo data for five cities, and
the web app on port 3000. You are ready when the log shows the web app as
healthy and the `seed` job has printed `demo data loaded`.

## Play a match

1. Open <http://localhost:3000>. The interface is in French by default.
2. Choose **Se connecter** (sign in) and use `yassine@moulballon.test` with the
   password `demo-password`. Yassine is a demo player who organises games.
3. Open **Terrains** (venues) and pick **Corniche Five Arena**.
4. Under **Réserver un créneau**, choose **Demain** (tomorrow), click a free
   time, and confirm with **Confirmer la réservation**. Payment is "cash at the
   venue" by default, so nothing else is asked.

**You should see** the booking page with "Ta réservation est confirmée."

Now switch sides:

5. Sign out from the menu under Yassine's name, then sign in as
   `owner@moulballon.test` (same password). Karim owns the three demo venues.
6. Open **Mes complexes** (my venues). Your booking is in **Prochaines
   réservations**, and the bell shows a new notification.
7. Click the globe at the top and choose **العربية**. The whole app turns
   Arabic and flips right to left. Switch back whenever you like.

## Peek behind the curtain

The web app is only one client. The API answers anyone who speaks HTTP:

```sh
curl -s http://localhost:8080/healthz
curl -s "http://localhost:8080/v1/venues?cityId=tangier" | head -c 400
```

The full contract is served at <http://localhost:8080/openapi.yaml>.

## Checkpoint

- [ ] You booked a slot as Yassine and saw it confirmed.
- [ ] Karim, the owner, sees the booking and a notification.
- [ ] You saw the app in Arabic, right to left.

<details>
<summary>Quiz: why did the booking appear on Karim's dashboard instantly, and the notification too?</summary>

Both read the same PostgreSQL database through the API. Creating the booking
also wrote a row in the `notifications` table for the venue's owner. There is
no message bus in between; chapter 2 shows exactly where this happens.

</details>

<details>
<summary>Quiz: what happens if two players click the same slot at the same moment?</summary>

One gets the booking, the other gets "Ce créneau vient d'être réservé par
quelqu'un d'autre". PostgreSQL itself refuses the second one, with an
exclusion constraint. Keep this in mind for the next chapter.

</details>

Stop the stack with `Ctrl+C`, or leave it running for the next chapter.
Next: [2. Follow the ball](02-follow-the-ball.md).
