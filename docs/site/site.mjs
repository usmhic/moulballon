// What is particular to this project. Texts are in content/, colours in theme.css.
export default {
  repo: 'usmhic/moulballon',
  license: 'AGPL-3.0-or-later',
  defaultLang: 'fr',
  themeColor: '#095c39',
  logo: {
    main: 'brand/logo.svg',
    dark: 'brand/logo-dark.svg',
    ar: 'brand/logo-ar.svg',
    arDark: 'brand/logo-ar-dark.svg',
    icon: 'brand/icon.svg',
  },
  fonts: [
    '@fontsource-variable/big-shoulders/opsz.css',
    '@fontsource/lalezar/index.css',
    '@fontsource-variable/archivo/index.css',
    '@fontsource-variable/cairo/index.css',
  ],
  openapi: 'api/openapi/openapi.yaml',
  // Guides: [page name, Markdown file]. Titles and summaries are in content/, under docs.
  docs: [
    {
      id: 'learn',
      pages: [
        ['tutorial', 'docs/tutorial/README.md'],
        ['tutorial-1', 'docs/tutorial/01-kick-off.md'],
        ['tutorial-2', 'docs/tutorial/02-follow-the-ball.md'],
        ['tutorial-3', 'docs/tutorial/03-your-first-goal.md'],
        ['tutorial-4', 'docs/tutorial/04-after-the-final-whistle.md'],
      ],
    },
    {
      id: 'architecture',
      pages: [
        ['architecture', 'docs/architecture.md'],
        ['design', 'docs/design.md'],
        ['scaling', 'docs/scaling.md'],
      ],
    },
    {
      id: 'build',
      pages: [
        ['development', 'docs/development.md'],
        ['mobile', 'mobile/README.md'],
        ['configuration', 'docs/configuration.md'],
        ['deployment', 'docs/deployment.md'],
        ['administration', 'docs/administration.md'],
      ],
    },
    {
      id: 'reference',
      pages: [
        ['api', 'docs/api.md'],
        ['payments', 'docs/payments.md'],
        ['push-notifications', 'docs/push-notifications.md'],
      ],
    },
    {
      id: 'examples',
      pages: [
        ['examples', 'examples/README.md'],
        ['example-api-client', 'examples/api-client/README.md'],
        ['example-push-gateway', 'examples/push-gateway/README.md'],
      ],
    },
    {
      id: 'contribute',
      pages: [
        ['contributing', 'CONTRIBUTING.md'],
        ['code-of-conduct', 'CODE_OF_CONDUCT.md'],
        ['security', 'SECURITY.md'],
        ['changelog', 'CHANGELOG.md'],
      ],
    },
  ],
  // Who to write to about the project.
  contact: 'https://oussama.hichou.me/#contact',
  // Where the figures in content/, under market, were published.
  market: [
    ['FIFA', 'https://inside.fifa.com/fr/news/le-maroc-prepare-le-terrain-pour-lavenir'],
    [
      'Hespress',
      'https://fr.hespress.com/495191-bensaid-annonce-pres-de-800-terrains-de-proximite-et-la-revision-de-la-loi-sur-les-federations-sportives.html',
    ],
    [
      'le360 / ANRT',
      'https://fr.le360.ma/economie/un-quart-des-marocains-achetent-desormais-en-ligne-en-hausse-de-65-en-cinq-ans_NJBP7FBCGJF4TCG4MKYEVOJMU4/',
    ],
  ],
  // The walkthrough's screenshots, by name in shots/<language>/.
  steps: ['phone-games', 'phone-game', 'phone-venue', 'phone-group', 'phone-me'],
  // What each side has: a web page and, when they have one, their version of the app.
  sides: [{ page: 'owner', app: 'phone-own' }, { page: 'admin' }],
  // The system, left to right.
  nodes: [
    { id: 'browser', column: 0, name: 'Browser' },
    { id: 'app', column: 0, name: 'Phone app' },
    { id: 'web', column: 1, name: 'SvelteKit' },
    { id: 'api', column: 1, name: 'Go API' },
    { id: 'worker', column: 1, name: 'Worker' },
    { id: 'db', column: 2, name: 'PostgreSQL 18' },
    { id: 'cmi', column: 2, name: 'CMI', optional: true },
    { id: 'push', column: 2, name: 'Push gateway', optional: true },
    { id: 'files', column: 2, name: 'Disk / S3', optional: true },
  ],
  stack: [
    [['Go 1.27', 'net/http', 'pgx', 'goose'], 'api'],
    [['PostgreSQL 18', 'GiST', 'earthdistance'], 'db'],
    [['SvelteKit 3', 'Svelte 5', 'Tailwind CSS 4', 'MapLibre GL'], 'web'],
    [['Expo 58', 'React Native', 'SwiftUI', 'Jetpack Compose'], 'mobile'],
    [['OpenAPI 3.1', 'openapi-fetch', 'Redocly'], 'contract'],
    [['go test', 'Vitest', 'Playwright', 'Maestro'], 'tests'],
    [['Docker', 'GitHub Actions', 'GHCR'], 'ops'],
  ],
  sample: {
    request: 'curl "http://localhost:8080/v1/games?limit=1"',
    response: `{
  "items": [
    {
      "title": "Match du soir à Malabata",
      "startsAt": "2026-12-24T20:00:00Z",
      "durationMinutes": 60,
      "format": "5v5",
      "skillLevel": "intermediate",
      "maxPlayers": 10,
      "playersCount": 4,
      "cityId": "tangier",
      "venueName": "Corniche Five Arena",
      "pricePerPlayerCents": 3000,
      "status": "open"
      // ...
    }
  ],
  "nextOffset": 1
}`,
  },
  contributeCommands: [
    'git clone https://github.com/usmhic/moulballon.git\nmake install\nmake dev-db',
    'make dev-api    # http://localhost:8080\nmake seed\nmake dev-web    # http://localhost:5173',
    'make format-check lint typecheck test\nmake mobile',
    'git switch -c feat/my-idea\ngit commit -m "feat(web): my idea"',
  ],
  wayLinks: [
    '{docs}/tutorial-3/',
    '{github}/tree/main/web/src/lib/i18n',
    '{github}/issues',
    '{docs}/security/',
  ],
};
