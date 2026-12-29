# Design

How Moul Ballon looks and why: the colours, the type, the shared components,
the accessibility rules and the screenshots. Everything here is defined once,
in [`web/src/app.css`](../web/src/app.css), as Tailwind CSS 4 theme tokens and
component classes. Pages use those tokens rather than raw colours, so a change
to the palette is a change to one file.

## Principles

- **The pitch first.** Green is the colour of the game. It carries the brand,
  the actions and the state "this is yours" (joined, booked, selected).
- **Calm surfaces, strong actions.** Backgrounds are near white with a hint of
  green; there is one primary button per screen.
- **Readable everywhere.** Phones in the sun, three scripts and two directions:
  contrast, type size and spacing are chosen for that, not for a mood board.
- **One app in four languages.** Nothing is designed in English and then
  squeezed: labels wrap, layouts flip in Arabic and numbers line up.

## Logo

<img src="../brand/logo.svg" alt="Moul Ballon" height="56"> &nbsp;&nbsp; <img src="../brand/logo-ar.svg" alt="مول البالون" height="56">

_Moul ballon_ is the one who brings the ball. The mark is that ball, seen as a
five-a-side: five panels for five players, and the seams between them draw the
five-pointed star of Morocco. Four panels are taken. The orange one is the free
spot, and it is yours. The spots bar on every game repeats the idea: one
segment per player, the first free one in orange.

| File in [`brand/`](../brand)      | Use it for                                              |
| --------------------------------- | ------------------------------------------------------- |
| `logo.svg`, `logo-dark.svg`       | The name beside the mark, on light and dark backgrounds |
| `logo-ar.svg`, `logo-ar-dark.svg` | The same in Arabic, with the mark on the right          |
| `icon.svg`                        | The mark on its tile: app icon, favicon, avatar         |
| `mark.svg`                        | The mark alone, on `pitch-800` or a darker green only   |
| `social.svg`                      | The picture shown when a page is shared                 |

- The name is _Moul Ballon_ in French, English and Spanish, and _مول البالون_ in
  Arabic.
- Leave a quarter of the mark's height clear around the logo, and do not show it
  under 16 px high.
- Never recolour the panels, turn the ball, or move the orange panel. In one
  colour, draw all five panels alike.
- The letters in the files are outlines, so they need no font installed.

After changing a file, run `pnpm --dir web icons`: it redraws the favicon, the
home screen icons and the sharing picture in `web/static/`.

## Colour

### Pitch, the brand green

Built in OKLCH with a steady hue (150 to 162), so every step reads as the same
green. Steps 600 to 950 sit at the edge of what screens can show and were
pulled back into the sRGB gamut.

| Token       | Hex       | Used for                                     |
| ----------- | --------- | -------------------------------------------- |
| `pitch-50`  | `#edfbef` | Selected rows, chips, icon tiles, hover      |
| `pitch-100` | `#d9f7de` | Badges, subtle fills                         |
| `pitch-200` | `#b5efc2` | Free for illustrations and charts            |
| `pitch-300` | `#86e19d` | Free for illustrations and charts            |
| `pitch-400` | `#50cc7b` | Free for illustrations and charts            |
| `pitch-500` | `#1baf60` | Free for illustrations and charts            |
| `pitch-600` | `#159155` | Spots bars, focus rings, input focus         |
| `pitch-700` | `#0f7648` | Primary buttons, links, map pins             |
| `pitch-800` | `#095c39` | The logo tile, the hero, theme colour, hover |
| `pitch-900` | `#05482d` | Pressed buttons                              |
| `pitch-950` | `#022c1c` | The name in the logo, text on orange         |

### Bib, the accent

The orange of a training bib. It means one thing: the free spot, and the first
thing to press on a dark background, like **Find a game** in the hero. Text on
it is always `pitch-950`. Use it sparingly, or it stops meaning anything.

| Token     | Hex       | Used for                                |
| --------- | --------- | --------------------------------------- |
| `bib-100` | `#ffe9db` | Subtle fills                            |
| `bib-200` | `#ffcfb0` | Pressed state on orange buttons         |
| `bib-300` | `#ff9a61` | Hover on orange buttons                 |
| `bib-400` | `#ff7a2f` | The free panel, the free spot, the hero |
| `bib-700` | `#b03e06` | Orange text on white                    |

### Sun, neutrals and status

| Token     | Hex       | Used for                                         |
| --------- | --------- | ------------------------------------------------ |
| `sun-400` | `#fbbf24` | Bars of full games, featured badges (with `ink`) |
| `sun-500` | `#f59e0b` | Free for illustrations                           |
| `sun-700` | `#b45309` | "Full" and other warning text on white           |
| `surface` | `#f5f9f6` | Page background                                  |
| `ink`     | `#15211a` | Body text                                        |
| `muted`   | `#5a675f` | Secondary text                                   |
| `line`    | `#dee5df` | Borders and dividers                             |

Errors use Tailwind's `red-600` and `red-700`. Avatars without a photo get one
of eight deep colours (in `Avatar.svelte`) picked from the name, so the same
player always has the same colour.

### Contrast

Text meets [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA (4.5:1, or 3:1
for large text):

| Pair                              | Ratio  |
| --------------------------------- | ------ |
| White on `pitch-700` (buttons)    | 5.7:1  |
| White on `pitch-800`              | 8.1:1  |
| `pitch-700` on `pitch-50` (chips) | 5.3:1  |
| `pitch-950` on `bib-400` (hero)   | 5.9:1  |
| `bib-700` on white                | 5.9:1  |
| `ink` on white                    | 16.6:1 |
| `muted` on white                  | 5.9:1  |
| `sun-700` on white (warnings)     | 5.0:1  |

`pitch-500` and `pitch-600` are below 4.5:1 on white: use them for bars,
borders and icons, never for body text.

## Typography

Two typefaces, both under the SIL Open Font License and self-hosted with
[Fontsource](https://fontsource.org), so pages load no third-party font server
and work offline once cached:

| Role           | Typeface                                                                                  | Where                           |
| -------------- | ----------------------------------------------------------------------------------------- | ------------------------------- |
| Latin scripts  | [Archivo](https://github.com/Omnibus-Type/Archivo) (variable, with a width axis)          | Everything by default           |
| Latin headings | The same file at 112% width and heavy weights, like the lettering on a scoreboard         | `h1` to `h3`, `.font-display`   |
| Arabic         | [Cairo](https://github.com/Gue3bara/Cairo) (variable), a compact kufi that reads at speed | Every element under `lang="ar"` |

The fonts are imported in `web/src/routes/+layout.svelte` and split by
character set, so a French page never downloads the Arabic font and the other
way round.

On the project website, titles use a louder pair: [Big Shoulders](https://fontsource.org/fonts/big-shoulders)
in capitals, like a match poster, and [Lalezar](https://fontsource.org/fonts/lalezar) in Arabic. The app
keeps Archivo and Cairo, which stay clear at small sizes.

- **Scale.** Body text is 14 to 16 px (`text-sm`, `text-base`). Page titles use
  `.h1` (24 px, 32 px from the `sm` breakpoint, extra bold); section titles use
  `.h2`; the home hero goes up to 60 px.
- **Headings** get a slight negative letter spacing and balanced line breaks
  (`text-wrap: balance`); paragraphs avoid lone last words
  (`text-wrap: pretty`).
- **Numbers** in times and dashboards use tabular figures (`time` elements and
  the `.tabular` class), so columns of prices and hours line up.
- **Arabic** switches the whole page to Cairo, with no negative
  letter spacing, which would break the joins between letters.

## Components

The shared classes in `app.css`, from most to least used:

| Class            | What it is                                                   |
| ---------------- | ------------------------------------------------------------ |
| `.card`          | White panel with a soft border and shadow, `rounded-card`    |
| `.btn-primary`   | The main action: `pitch-700`, white text. One per screen     |
| `.btn-secondary` | Other actions: white with a border                           |
| `.btn-ghost`     | Actions in toolbars and the header                           |
| `.btn-danger`    | Cancel a game or a booking, delete                           |
| `.chip`          | Small label for format, level, price or status               |
| `.input`         | Text fields and selects, with a green focus ring             |
| `.label`         | The label above a field                                      |
| `.pill`          | A choice to press: filters and tabs, green when selected     |
| `.filters`       | Selects above a list: two by two on phones, else in one line |
| `.foldable`      | A form whose `.folds` fields hide on phones until asked for  |
| `.thumb-bar`     | The one thing to do, fixed above the tab bar on phones       |
| `.check`         | A checkbox with its label, sized like an input               |
| `.more`          | A link that stands alone, such as "See all"                  |
| `.h1`, `.h2`     | Page and section titles                                      |
| `.link`          | An inline link                                               |
| `.page`          | The page container: 72 rem wide, leaves room for the tab bar |

The Svelte components in `web/src/lib/components/` build on them: `GameCard`,
`VenueCard`, `PlayerCard`, `BookingRow`, `SpotsBar`, `Avatar`, `EmptyState`,
`BallMark` (the
logo's ball), `PitchArt` (drawn in place of a missing photo), `Icon` (one inline SVG set) and `MapView` (MapLibre GL).

## Layout and accessibility

- **Phones first.** Every page works from 360 px wide. On phones the main
  navigation is a tab bar at the bottom; from the `md` breakpoint it moves to
  the header. Browser tests fail if a page scrolls sideways.
- **Right to left.** Arabic pages set `dir="rtl"`. Layouts use logical
  properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) so they flip by
  themselves; arrows that point "forward" get the `.flip-rtl` class.
- **Keyboard.** Every control is a link, a button or a form field, focus is
  always visible (a 2 px `pitch-600` outline), and a "Skip to content" link
  comes first.
- **Screen readers.** Icons are decorative (`aria-hidden`) unless they are the
  only content of a button, which then has an `aria-label`. The map is a named
  region, and the games and venues it shows are also listed as text.
- **Motion and colour.** Nothing depends on colour alone: a full game says
  "Full", not only a grey bar.

## Phone app

The [phone app](../mobile/README.md) keeps the brand and leaves the rest to the phone: its tab bar,
headers, menus, date pickers and icons are the system's. `mobile/src/ui/theme.ts` holds the same palette
for light and dark, titles use Archivo or Cairo like the website, and text uses the system font.

- **System controls** take the brand's green too: menus, segments and date pickers on Android would
  otherwise use the colours of the wallpaper. What only the phone can draw, such as the buttons of its
  alerts and the text cursor, gets the green from `mobile/plugins/brand-tint.js`.
- **Icons.** The iPhone has a light, a dark and a tinted icon; Android has one that fits any shape and
  a single-colour one for themed home screens. The opening screen is the tile's green, or the night
  green when the phone is dark. `pnpm --dir mobile icons` draws them all from `brand/`.
- **Logo.** The full name is used where the app introduces itself, in Latin or Arabic letters, light or
  dark. The ball alone is for icons.
- **First question.** The app opens on two large cards: play, or manage a venue. A new owner then sees
  five numbered steps up to a published venue; the orange one is next, green ones are done.
- **Sizes.** Pages are at most 640 points wide and centred; lists show one, two or three cards side by
  side. Everything turns with the phone, clear of the notch.

## Screenshots

Taken from the demo data with `pnpm --dir web screenshots` (see
[development](development.md#screenshots)). Maps are hidden in the pictures.

| Home (English)                    | Games (English)                      |
| --------------------------------- | ------------------------------------ |
| ![Home page](images/home.png)     | ![Games list](images/games.png)      |
| **Pitches (English)**             | **Owner dashboard (English)**        |
| ![Venues list](images/venues.png) | ![Owner dashboard](images/owner.png) |

**A game in French, signed in as the organiser**

![A game in French](images/game-fr.png)

| A game on a phone                            | Profile                                          | Home in Spanish                                    | A venue in Arabic                                   |
| -------------------------------------------- | ------------------------------------------------ | -------------------------------------------------- | --------------------------------------------------- |
| ![A game on a phone](images/game-mobile.png) | ![A player's profile](images/profile-mobile.png) | ![Home page in Spanish](images/home-mobile-es.png) | ![Venue page in Arabic](images/venue-mobile-ar.png) |

## Changing the design

1. Change the tokens or classes in `web/src/app.css`. Keep the names; pages
   depend on them. Colours have a twin in `mobile/src/ui/theme.ts`.
2. Check contrast for any new text colour (for example with the
   [WebAIM contrast checker](https://webaim.org/resources/contrastchecker/))
   and update the tables above.
3. Look at the result in French, Arabic and on a phone: `make dev-web`, then
   the language menu and your browser's device toolbar.
4. Refresh the screenshots with `pnpm --dir web screenshots` and commit them
   with the change.
