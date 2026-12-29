// Takes the screenshots used in the README and the docs (docs/images/).
//
// Run it against a stack loaded with the demo data from `moulballon seed`:
//
//   docker compose up --build -d && docker compose run --rm seed
//   pnpm --dir web screenshots
//
// It drives a Chromium installed with `pnpm exec playwright install chromium`.
// Set CDP_URL (for example http://localhost:9222) to use a Chromium that is
// already running instead, and E2E_BASE_URL when the web app is not on
// http://localhost:3000 (API_URL when the API is not on port 8080). Maps are hidden, because their tiles come from a
// third-party server and would make the pictures change from run to run.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
const out = fileURLToPath(new URL('../../docs/images/', import.meta.url));
const desktop = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const mobile = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};

const browser = process.env.CDP_URL
  ? await chromium.connectOverCDP(process.env.CDP_URL)
  : await chromium.launch();
await mkdir(out, { recursive: true });

/** The first id that the public API lists for a collection. */
async function firstId(path) {
  const page = await browser.newPage();
  const res = await page.request.get(new URL(path, base).href);
  const body = await res.json();
  await page.close();
  return (body.items ?? body)[0].id;
}

/** Signs someone in. The API takes 10 tries a minute from one address, and the browser tests use some. */
async function signIn(email) {
  const ctx = await browser.newContext({ baseURL: base });
  const page = await ctx.newPage();
  for (let attempt = 1; ; attempt++) {
    await page.goto('/login');
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=password]').fill('demo-password');
    await page.locator('main form button.btn-primary').click();
    try {
      await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });
      break;
    } catch (error) {
      if (attempt === 2) throw error;
      await page.waitForTimeout(60_000);
    }
  }
  const session = await ctx.storageState();
  await ctx.close();
  return session;
}

const sessions = new Map();

async function context(device, locale, email) {
  if (email && !sessions.has(email)) sessions.set(email, await signIn(email));
  const ctx = await browser.newContext({
    ...device,
    baseURL: base,
    colorScheme: 'light',
    storageState: sessions.get(email),
  });
  await ctx.addCookies([{ name: 'mb_locale', value: locale, url: base }]);
  return ctx;
}

async function shoot(ctx, path, file) {
  const page = await ctx.newPage();
  await page.goto(path, { waitUntil: 'networkidle' });
  await page.addStyleTag({
    content:
      'div:has(> [role=region][aria-label]) { display: none } html { scrollbar-width: none } * { caret-color: transparent }',
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out + file });
  await page.close();
  console.log(`docs/images/${file}`);
}

// The API's address, for finding a game and a venue to show.
const api = process.env.API_URL ?? base.replace(/:\d+$/, ':8080');
const gameId = await firstId(`${api}/v1/games`);
const venueId = await firstId(`${api}/v1/venues`);

const enDesktop = await context(desktop, 'en');
await shoot(enDesktop, '/', 'home.png');
await shoot(enDesktop, '/games', 'games.png');
await shoot(enDesktop, '/venues', 'venues.png');

const owner = await context(desktop, 'en', 'owner@moulballon.test');
await shoot(owner, '/owner', 'owner.png');

const admin = await context(desktop, 'en', 'admin@moulballon.test');
await shoot(admin, '/admin', 'admin.png');

const player = await context(mobile, 'en', 'yassine@moulballon.test');
await shoot(player, `/games/${gameId}`, 'game-mobile.png');
await shoot(player, '/me', 'profile-mobile.png');

const esMobile = await context(mobile, 'es');
await shoot(esMobile, '/', 'home-mobile-es.png');

const arMobile = await context(mobile, 'ar');
await shoot(arMobile, `/venues/${venueId}`, 'venue-mobile-ar.png');

const frDesktop = await context(desktop, 'fr', 'yassine@moulballon.test');
await shoot(frDesktop, `/games/${gameId}`, 'game-fr.png');

await browser.close();
