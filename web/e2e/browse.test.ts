import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, expectNoRawKeys } from './helpers.js';

const pages = ['/', '/games', '/venues', '/players', '/about', '/login', '/register'];

for (const path of pages) {
  test(`${path} renders translated text and fits the screen`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expectNoRawKeys(page);
    await expectNoHorizontalScroll(page);
  });
}

test('pages fit a tablet held upright', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  for (const path of pages) {
    await page.goto(path);
    await expectNoHorizontalScroll(page);
  }
});

test('a visitor can open a game and a venue from the lists', async ({ page }) => {
  await page.goto('/games');
  await page.locator('main a[href^="/games/"]:not([href="/games/new"])').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Connecte-toi pour rejoindre')).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.goto('/venues');
  await page.locator('main a[href^="/venues/"]').first().click();
  await expect(page.getByRole('heading', { name: 'Réserver un créneau' })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('on a phone the filters fold away and the join button stays in reach', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/games?city=all');
  const level = page.getByLabel('Niveau');
  await expect(page.getByLabel('Ville')).toBeVisible();
  await expect(level).toBeHidden();
  await page.getByText('Filtres').click();
  await expect(level).toBeVisible();
  await level.selectOption('intermediate');
  await expect(page).toHaveURL(/skillLevel=intermediate/);
  await expect(level).toBeVisible();
  await expectNoHorizontalScroll(page);

  await page.goto('/games?city=all');
  await page.locator('main a[href^="/games/"]:not([href="/games/new"])').first().click();
  await expect(page.getByRole('link', { name: 'Connecte-toi pour rejoindre' })).toBeInViewport();
  await expectNoHorizontalScroll(page);
});

test('without signal there is a page that says so, in the right language', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await context.setOffline(true);
  await page.goto('/venues');
  await expect(page.getByRole('heading', { name: 'Pas de connexion' })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole('heading', { name: 'Terrains', level: 1 })).toBeVisible();
});

test('the language menu switches to English, Spanish and Arabic', async ({ page }) => {
  await page.goto('/games');
  await page.getByLabel('Langue').click();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Games', level: 1 })).toBeVisible();

  await page.getByLabel('Language').click();
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByRole('heading', { name: 'Partidos', level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');

  await page.getByLabel('Idioma').click();
  await page.getByRole('button', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expectNoHorizontalScroll(page);
});

test('the health endpoint answers', async ({ request }) => {
  const res = await request.get('/healthz');
  expect(res.ok()).toBe(true);
});
