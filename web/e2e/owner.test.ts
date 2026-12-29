import { expect, test } from '@playwright/test';
import { as, expectNoHorizontalScroll, expectNoRawKeys } from './helpers.js';

test.describe('signed in as a venue owner', () => {
  test.use(as('owner'));

  test('sees the dashboard, bookings and venue editor', async ({ page }) => {
    await page.goto('/owner');
    await expect(page.getByRole('heading', { name: 'Vue d’ensemble', level: 1 })).toBeVisible();
    await expectNoRawKeys(page);
    await expectNoHorizontalScroll(page);

    await page.getByRole('link', { name: 'Complexes', exact: true }).click();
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
      await expect(page.getByRole('heading', { name: 'Vue d’ensemble', level: 1 })).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }

  test('uploads a large venue photo and deletes it', async ({ page }, testInfo) => {
    // Both projects would edit the same venue at once.
    test.skip(testInfo.project.name !== 'desktop', 'runs once, on desktop');
    await page.goto('/owner/venues');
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
    // Choosing the photo is enough: there is no second button.
    await expect(photos).toHaveCount(before + 1);
    await expect(page).toHaveURL(/tab=photos/);

    await page.getByRole('button', { name: 'Supprimer' }).last().click();
    await expect(photos).toHaveCount(before);
  });
});

test('a new owner goes from signing up to a venue that players can book', async ({ page }) => {
  await page.goto('/register?role=owner');
  await page.getByLabel('Nom').fill('Gérant E2E');
  await page.getByLabel('E-mail').fill(`owner-${Date.now()}-${Math.random()}@moulballon.test`);
  await page.getByLabel('Mot de passe').fill('e2e-password-123');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();

  await expect(page).toHaveURL('/owner/venues/new');
  await expectNoRawKeys(page);
  await expectNoHorizontalScroll(page);
  await page.getByLabel('Nom du complexe').fill('Complexe E2E');
  await page.getByLabel('Adresse').fill('1 rue du Test');
  await page.getByRole('button', { name: 'Créer et continuer' }).click();

  await expect(page).toHaveURL(/tab=pitches/);
  await expect(page.getByRole('button', { name: 'Publier' })).toBeDisabled();
  // Whoever leaves here finds the way back on the first page.
  await page.goto('/owner');
  await expect(page.getByRole('heading', { name: 'Bienvenue, Gérant !' })).toBeVisible();
  await page.locator('main').getByRole('link', { name: 'Continuer' }).click();
  await page.getByLabel('Nom du terrain').fill('Terrain A');
  await page.getByLabel('Prix par heure').fill('300');
  await page.getByRole('button', { name: 'Ajouter un terrain' }).click();

  await page.getByRole('link', { name: 'Continuer : Horaires' }).click();
  await expect(page).toHaveURL(/tab=hours/);
  await page.getByLabel('Ouverture').first().fill('10:00');
  await page.getByLabel('Fermeture').first().fill('23:00');
  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await page.getByRole('button', { name: 'Publier' }).click();
  await expect(page.getByRole('link', { name: 'Voir la page publique' })).toBeVisible();
  await page.goto('/owner');
  await expect(page.getByRole('heading', { name: 'Vue d’ensemble', level: 1 })).toBeVisible();
});
