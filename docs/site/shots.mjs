// The scenes for screenshots.mjs. The phones show the mobile app instead: see README.md.
// Start the app with its demo data first:
//   docker compose up --build -d && docker compose run --rm seed
const base = process.env.APP_URL ?? 'http://localhost:3000';
const api = process.env.API_URL ?? 'http://localhost:8080';
const first = async (path) => (await (await fetch(api + path)).json()).items[0].id;
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const player = 'yassine@moulballon.test';

export default {
  base,
  ids: async () => ({
    game: await first('/v1/games'),
    venue: await first('/v1/venues?q=Corniche'),
  }),
  cookies: (lang) => [{ name: 'mb_locale', value: lang, url: base }],
  async signIn(page, email) {
    await page.goto('/login');
    await page.fill('input[name=email]', email);
    await page.fill('input[name=password]', 'demo-password');
    await page.locator('main form button.btn-primary').click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  },
  shots: [
    { name: 'home', device: 'desktop', path: () => '/' },
    { name: 'games', device: 'desktop', path: () => '/games' },
    { name: 'owner', device: 'desktop', as: 'owner@moulballon.test', path: () => '/owner' },
  ],
};
