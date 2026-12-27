# Moul Ballon for iPhone and Android

The players' app: [Expo](https://docs.expo.dev) with expo-router, and the phone's own controls. Players
find a game, join it or organise one, book and pay for a pitch, and keep up with their groups. Venue
owners and administrators manage their pages on the website, which the app opens for them.

## Run it

Start the API with its demo data first (`make dev-api` and `make seed`, or the whole stack with
Docker), then from the repository root:

```sh
make mobile-install
cp mobile/.env.example mobile/.env   # on a real phone, use your computer's LAN address
make dev-mobile                      # then open it in a simulator or on a phone
```

| Script           | What it does                                                   |
| ---------------- | -------------------------------------------------------------- |
| `start`          | Development server                                             |
| `android`, `ios` | Builds the native app and opens it on a simulator or a phone   |
| `lint`, `format` | Prettier and ESLint                                            |
| `check`          | Type check                                                     |
| `test`           | Unit tests (Vitest): session, times, prices, form rules        |
| `bundle`         | Exports the JavaScript of both platforms, as CI does           |
| `icons`          | Redraws the icons in `assets/` from the logo files in `brand/` |

`make mobile` runs every check. Store builds are in
[deployment](../docs/deployment.md#phone-app).

## Layout

```text
app/                  screens, one file per route; the addresses are the website's
  (tabs)/               games, pitches, groups and me, each with its own native header
  games/, venues/, bookings/, groups/, players/, invite/
  login.tsx, forgot.tsx, settings.tsx, account.tsx, notifications.tsx, connections.tsx
src/
  api.ts, session.ts    typed API client, and the sign-in kept in the phone's keystore
  app-state.tsx         language, player, cities and unread count: `useApp()`
  messages.ts           the few texts only the app needs
  theme.ts, ui-theme.ts colours, light and dark, and text styles: `useUi()`
  ui.tsx, menu.tsx, when-field.tsx, stepper.tsx, cards.tsx   the building blocks
  use-load.ts, use-action.ts   loading a page, and doing one thing at a time
  *.test.ts             tests, next to what they test
walkthrough/          what the robot does on the simulators, for GitHub Actions
```

The app is its own package, with its own lockfile, but it reads the website's texts, formats and API
types straight from `web/src/lib` through the `#lib/*` alias. A text, a city or an API change therefore
reaches both. Only import files there that use neither Svelte nor `$app`.

## Good to know

- **Times** are Moroccan everywhere, whatever the phone says. Pickers work with
  `YYYY-MM-DDTHH:MM` text; `casablancaToUtc` turns it into an instant.
- **Sign-in:** the API's refresh tokens work once, so requests that need a new token share one refresh
  (`src/session.ts`).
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
| Pages with a form           | `FormPage` keeps the field and the button above the keyboard       |
| Cards that open a page      | `CardLink`, with the iOS preview and zoom                          |
| Buttons inside a list's row | `buttons` of `Row`, so screen readers find them                    |

## On real phones' software

`.github/workflows/mobile-native.yml` builds the app and uses it on an iPhone simulator and an Android
emulator, following the steps in `walkthrough/`: join a game, book and pay for a pitch, organise a game
on it, switch to Arabic. When a screen or a text in them changes, change them too. The pictures are in
the run's artifacts, and in small at the end of each job's log.
