import { expect, test } from '@playwright/test';
import { as, DEMO_PASSWORD, expectNoHorizontalScroll, expectNoRawKeys } from './helpers.js';

test('the admin panel stays hidden from everyone else', async ({ browser }) => {
  for (const who of ['player', 'owner'] as const) {
    const page = await (await browser.newContext(as(who))).newPage();
    expect((await page.goto('/admin'))?.status(), who).toBe(404);
    expect((await page.goto('/admin/people'))?.status(), who).toBe(404);
  }
});

test.describe('signed in as an admin', () => {
  test.use(as('admin'));

  for (const [path, heading] of [
    ['/admin', 'Vue d’ensemble'],
    ['/admin/people', 'Comptes'],
    ['/admin/venues', 'Complexes'],
    ['/admin/bookings', 'Réservations'],
    ['/admin/games', 'Matchs'],
    ['/admin/groups', 'Groupes'],
    ['/admin/cities', 'Villes'],
    ['/admin/activity', 'Journal'],
  ]) {
    test(`opens ${path}`, async ({ page }) => {
      await page.goto(path!);
      await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
      await expect(page.locator('header [aria-current="page"]')).toBeInViewport();
      await expectNoRawKeys(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test('finds an account by typing', async ({ page }) => {
    await page.goto('/admin/people');
    await page.getByRole('searchbox').fill('karim');
    await expect(page.locator('main li')).toHaveCount(1);
    await expect(page).toHaveURL(/q=karim/);
    await expect(page.locator('main li')).toContainText('owner@moulballon.test');
  });

  test('edits the venue of an owner without leaving the panel', async ({ page }) => {
    await page.goto('/admin/venues');
    await page.locator('main').getByRole('link', { name: 'Modifier' }).first().click();
    await expect(page).toHaveURL(/\/owner\/venues\//);
    await expect(page.locator('header').getByText('Administration')).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('suspends an account, which cannot sign in until it is restored', async ({
    page,
    browser,
  }, testInfo) => {
    // Both projects would change the same account at once.
    test.skip(testInfo.project.name !== 'desktop', 'runs once, on desktop');
    await page.goto('/admin/people?q=newowner');
    await page.getByRole('button', { name: 'Suspendre' }).click();
    await page.getByRole('dialog').getByLabel('Motif').fill('Essai');
    await page.getByRole('dialog').getByRole('button', { name: 'Suspendre' }).click();
    await expect(page.locator('main li')).toContainText('Suspendu');
    await expect(page.locator('main li')).toContainText('Essai');

    const signedOut = { storageState: { cookies: [], origins: [] } };
    const visitor = await (await browser.newContext(signedOut)).newPage();
    await visitor.goto('/login');
    await visitor.getByLabel('E-mail').fill('newowner@moulballon.test');
    await visitor.getByLabel('Mot de passe').fill(DEMO_PASSWORD);
    await visitor.getByRole('button', { name: 'Se connecter' }).click();
    await expect(visitor.getByRole('alert')).toContainText('Ce compte est suspendu');

    await page.getByRole('button', { name: 'Rétablir' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Rétablir' }).click();
    await expect(page.locator('main li')).not.toContainText('Suspendu');
    await visitor.getByLabel('Mot de passe').fill(DEMO_PASSWORD);
    await visitor.getByRole('button', { name: 'Se connecter' }).click();
    await expect(visitor).toHaveURL('/owner');

    await page.goto('/admin/activity');
    await expect(page.locator('main li').nth(0)).toContainText('Compte rétabli');
    await expect(page.locator('main li').nth(1)).toContainText('Essai');
  });
});
