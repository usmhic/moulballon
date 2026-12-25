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

  // Phones have a bar with five entries, so the owner space is linked from "Moi" instead.
  for (const { screen, width, from } of [
    { screen: 'phone', width: 360, from: 'main' },
    { screen: 'tablet', width: 768, from: 'header' },
  ]) {
    test(`reaches the owner space from "Moi" on a ${screen}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1024 });
      await page.goto('/me');
      await expectNoRawKeys(page);
      await expectNoHorizontalScroll(page);
      await page.locator(`${from} a[href="/owner"]`).click();
      await expect(page.getByRole('heading', { name: 'Mes complexes', level: 1 })).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }

  test('uploads a large venue photo and deletes it', async ({ page }, testInfo) => {
    // Both projects would edit the same venue at once.
    test.skip(testInfo.project.name !== 'desktop', 'runs once, on desktop');
    await page.goto('/owner');
    await page.locator('main a[href^="/owner/venues/"]:not([href$="/new"])').first().click();
    await page.waitForURL(/\/owner\/venues\/[^/?]+$/);
    await page.goto(page.url() + '?tab=photos');
    const photos = page.locator('main ul img');
    const before = await photos.count();

    // A 3 MB PNG: well above the web server's default 512 kB body limit.
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(3 << 20, 1),
    ]);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'pitch.png',
      mimeType: 'image/png',
      buffer: png,
    });
    await page.getByRole('button', { name: 'Importer' }).click();
    await expect(photos).toHaveCount(before + 1);
    await expect(page).toHaveURL(/tab=photos/);

    await page.getByRole('button', { name: 'Supprimer' }).last().click();
    await expect(photos).toHaveCount(before);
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
