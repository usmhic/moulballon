// The scenes for screenshots.mjs. The phones show the mobile app instead: see README.md.
// Start the app with its demo data first:
//   docker compose up --build -d && docker compose run --rm seed
const base = process.env.APP_URL ?? 'http://localhost:3000';

export default {
  base,
  ids: async () => ({}),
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
    { name: 'admin', device: 'desktop', as: 'admin@moulballon.test', path: () => '/admin' },
  ],
};
