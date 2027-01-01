# Running the platform

For the people who run Moul Ballon day to day. The admin panel is at `/admin`
on the website, in French, English, Arabic and Spanish, and works in a phone's
browser too. The phone app has none of it.

## Who can do what

| Kind of account | Opens on                                 | Can                                                                  |
| --------------- | ---------------------------------------- | -------------------------------------------------------------------- |
| Player          | the games                                | join and organise games, book pitches, run groups                    |
| Venue owner     | `/owner`, or the owner's side of the app | everything a player can, and run venues, pitches, hours and bookings |
| Admin           | `/admin`                                 | see everything, and change what the pages below allow                |

A player becomes an owner alone, from the settings or the page for owners (`/owner/start`). Only an
admin makes another admin.

## The first admin

Sign up on the website, then, on the server:

```sh
docker compose exec api moulballon admin you@example.com
```

Name the others in the panel, under **Accounts**. Nobody can change their own
account there, so one admin always remains.

## The pages

| Page     | What it is for                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------- |
| Overview | What is waiting, the last 30 days next to the 30 before, bookings per day, totals since the start |
| Accounts | Find someone by name, e-mail or phone; suspend or restore them; choose the admins                 |
| Venues   | Find a venue by name, address or owner; suspend it, or publish it again                           |
| Bookings | Find a booking by player, e-mail or venue; cancel it; mark a refund as made                       |
| Games    | Find a game by title, place or organiser, and cancel it                                           |
| Groups   | Find a group, and delete it                                                                       |
| Cities   | Open a city to players and owners, or close it                                                    |
| Activity | What each admin did, latest first. Nobody can edit it                                             |

Start with **To do** on the overview: refunds to make, and venues published this
week that deserve a look. Venues go online without waiting for an admin.

## What each decision does

| Decision           | What happens                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Suspend an account | Signed out at once, on every device, and told why by e-mail. Its venues, games and profile leave the public lists. Bookings already made stay           |
| Restore an account | It can sign in again, and what it published is visible again                                                                                            |
| Remove admin role  | Counts at once. The account stays: an owner if it runs venues, a player if not                                                                          |
| Suspend a venue    | Players no longer see it and can't book. Bookings already made stay. Its owner can't publish it again: only an admin can                                |
| Publish a venue    | Needs at least one pitch and opening hours, as for its owner                                                                                            |
| Cancel a booking   | The player and the owner are told, with your reason, and the slot is free again. If it was paid by card, a refund becomes due                           |
| Mark as refunded   | Takes it off the list and records who did it. **It moves no money**: refund the card in CMI's merchant space first. See [payments](payments.md#refunds) |
| Cancel a game      | Everyone who joined is told                                                                                                                             |
| Delete a group     | It is gone for good, with its members' list                                                                                                             |
| Close a city       | It leaves the menus of players and owners                                                                                                               |

## Opening a city

About forty Moroccan cities are in the database, and twelve are open. Open one
under **Cities** once a first venue there is ready, so that nobody finds an empty
page. Adding a city that isn't in the list is a migration: see
[scaling](scaling.md).

## Good habits

- Give admin rights to people, not to a shared mailbox: the log is only useful
  if each admin has their own account.
- Remove them the day someone leaves. It counts at once, even in a tab that is
  still open.
- Always fill in the reason: the person reads it as it is.
- An admin sees players' phone numbers and e-mails. Look someone up only when
  there is a reason to.

The API behind the panel starts with `/v1/admin/`: see [the API](api.md).
