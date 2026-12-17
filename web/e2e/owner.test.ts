import { expect, test } from '@playwright/test';
import { as, expectNoHorizontalScroll, expectNoRawKeys } from './helpers.js';

test.describe('signed in as a venue owner', () => {
  test.use(as('owner'));

  test('sees the dashboard, bookings and venue editor', async ({ page }) => {
    await page.goto('/owner');
    await expect(page.getByRole('heading', { name: 'Mes complexes', level: 1 })).toBeVisible();
    await expectNoRawKeys(page);

    await page.locator('main a[href^="/owner/venues/"]:not([href$="/new"])').first().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoRawKeys(page);
    await expectNoHorizontalScroll(page);

    await page.goto('/owner/bookings');
    await expectNoRawKeys(page);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('signed in as an admin', () => {
  test.use(as('admin'));

  test('sees the administration page', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible();
    await expectNoRawKeys(page);
    await expectNoHorizontalScroll(page);
  });
});
