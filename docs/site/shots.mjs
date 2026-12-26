// The scenes for screenshots.mjs. Start the app with its demo data first:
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
    { name: 'phone-home', device: 'phone', path: () => '/' },
    { name: 'phone-games', device: 'phone', path: () => '/games' },
    {
      name: 'phone-game',
      device: 'phone',
      // Someone who has not joined yet, so the picture shows the button.
      as: 'nora@moulballon.test',
      path: (ids) => `/games/${ids.game}`,
      hide: 'div:has(> [role=region][aria-label])',
    },
    {
      name: 'phone-venue',
      device: 'phone',
      as: player,
      path: (ids) => `/venues/${ids.venue}?date=${tomorrow}`,
      // Pick an evening slot, so the picture shows a booking about to be made.
      before: async (page) => {
        await page.locator('button[aria-pressed]:enabled').nth(-3).click();
        await page.locator('button[aria-pressed=true]').scrollIntoViewIfNeeded();
        await page.mouse.wheel(0, 260);
        await page.waitForTimeout(300);
      },
    },
    {
      name: 'phone-group',
      device: 'phone',
      as: player,
      path: () => '/groups',
      before: async (page) => {
        await page
          .locator('main a.card, main a[href^="/groups/"]:not([href$="new"])')
          .first()
          .click();
        await page.waitForURL(/groups\/[0-9a-f]/);
        await page.waitForLoadState('networkidle');
      },
    },
    { name: 'phone-me', device: 'phone', as: player, path: () => '/me' },
  ],
};
