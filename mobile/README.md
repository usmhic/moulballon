# Moul Ballon for iPhone and Android

The app of players and venue owners: [Expo](https://docs.expo.dev) with expo-router, and the phone's own
controls. Players find a game, join it or organise one, book and pay for a pitch, and keep up with their
groups. Owners see their day and their bookings, say who came, and set up their venues: details, pitches,
hours, photos and closures. Administrators work on the website only.

## Run it

Start the API with its demo data first (`make dev-api` and `make seed`, or the whole stack with
Docker), then from the repository root:

```sh
make mobile-install
cp mobile/.env.example mobile/.env   # on a real phone, use your computer's LAN address
make dev-mobile                      # then open it in a simulator or on a phone
```

| Script           | What it does                                                                 |
| ---------------- | ---------------------------------------------------------------------------- |
| `start`          | Development server                                                           |
| `android`, `ios` | Builds the native app and opens it on a simulator or a phone                 |
| `lint`, `format` | Prettier and ESLint                                                          |
| `check`          | Type check                                                                   |
| `test`           | Unit tests (Vitest): session, times, prices, form rules, layout, API address |
| `bundle`         | Exports the JavaScript of both platforms, as CI does                         |
| `icons`          | Redraws the icons in `assets/` from the logo files in `brand/`               |

`make mobile` runs every check. Store builds are in
[deployment](../docs/deployment.md#phone-app).

## Layout

```text
app/                  screens, one file per route; the addresses are the website's
  welcome.tsx           the first question: play, or manage a venue
  (tabs)/               the player's side: games, pitches, groups and me, each with its own native header
  owner/                the owner's side: (tabs) with the day, bookings, venues and me, then venues/
  games/, venues/, bookings/, groups/, players/, invite/
  login.tsx, forgot.tsx, settings.tsx, account.tsx, notifications.tsx, connections.tsx
src/                  each folder only uses the ones below it, which ESLint checks
  parts/                football: cards, forms, the slot picker, a venue's first steps
  ui/                   building blocks and the brand: `Page`, `CardList`, `Button`, `useUi()`, `theme.ts`
  state/                `useApp()` (language, account, side, cities), `useLoad()`, `useAction()`, booking and paying
  api/                  typed API client, its address, and the sign-in kept in the phone's keystore
  device/               the phone's own features: photos, position, sharing, haptics
  domain/               plain rules without React: times, slots, form rules, layout, the app's own texts
plugins/              the brand's colour for alerts and text cursors, set when the apps are built
walkthrough/          what the robot does on the simulators, for GitHub Actions
```

The app is its own package, with its own lockfile, but it reads the website's texts, formats and API
types straight from `web/src/lib` through the `#lib/*` alias. A text, a city or an API change therefore
reaches both. Only import files there that use neither Svelte nor `$app`.

## Good to know

- **Two sides:** `home` in `useApp()` says which pages the app opens on: the first question, the player's
  or the owner's. `app/_layout.tsx` only lets the pages of that side open. `setMode()` changes sides, and
  after signing in, `router.dismissTo('/')` leads to whichever is right.
- **Times** are Moroccan everywhere, whatever the phone says. Pickers work with
  `YYYY-MM-DDTHH:MM` text; `casablancaToUtc` turns it into an instant.
- **Sign-in:** the API's refresh tokens work once, so requests that need a new token share one refresh
  (`src/api/session.ts`). The tokens are encrypted by the phone, stay on it
  and are in no backup.
- **HTTPS only:** an app built for players refuses an API address without it (`src/api/address.ts`). Only
  the development server and `localhost` may do without.
- **Every screen size:** use `Page` for text and forms, and `CardList` for cards. `useLayout()` gives
  the widths for anything else.
- **Paying** opens the gateway's page in the phone's browser, over the app, and
  `moulballon://bookings/…` brings the player back. See [payments](../docs/payments.md).
- **Arabic** turns the layout around, which needs a restart: the app does it by itself.
- **Notifications** show in the app. It does not register for push notifications yet: that needs a
  [gateway](../docs/push-notifications.md) and the stores' credentials.

## Native first

Use what the phone already has before drawing something new:

| For                         | Use                                                                |
| --------------------------- | ------------------------------------------------------------------ |
| Tabs                        | `NativeTabs` from `expo-router/native-tabs`                        |
| Titles, back, search        | the native stack header, `Stack.SearchBar`                         |
| Menus, dates and segments   | `@expo/ui`: SwiftUI on iOS, Jetpack Compose on Android             |
| Icons                       | `Icon`, which draws SF Symbols or Material Symbols                 |
| Confirmations               | `Alert.alert`, with a `cancel` and a `destructive` button          |
| Feedback                    | `haptics`: `select` for choices, `success` and `error` for results |
| A page that scrolls         | `Page`, and `CardList` for cards                                   |
| Two to four choices         | `Segments`                                                         |
| Pages with a form           | `FormPage` keeps the field and the button above the keyboard       |
| Cards that open a page      | `CardLink`, with the iOS preview and zoom                          |
| Buttons inside a list's row | `buttons` of `Row`, so screen readers find them                    |

## On real phones' software

`.github/workflows/mobile-native.yml` builds the app and uses it on an iPhone simulator and an Android
emulator, following the steps in `walkthrough/`: join a game, book and pay for a pitch, organise a game
on it, switch to Arabic, run a venue as its owner, then look around on a small phone and on a tablet, upright and on its side, in the
dark. When a screen or a text in them changes, change them too. The pictures are in
the run's artifacts, and in small at the end of each job's log.
