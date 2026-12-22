import { expect, test } from '@playwright/test';
import { as, expectNoHorizontalScroll, expectNoRawKeys } from './helpers.js';

test('a new player can sign up', async ({ page }) => {
  const email = `e2e-${Date.now()}-${Math.round(Math.random() * 1e6)}@example.test`;
  await page.goto('/register');
  await page.getByLabel('Nom').fill('Joueur E2E');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Mot de passe').fill('e2e-password-123');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page).not.toHaveURL(/\/register/);
  await expectNoRawKeys(page);

  await page.goto('/me');
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/me');
  await expect(page).toHaveURL(/\/login/);
});

test.describe('signed in as a player', () => {
  test.use(as('player'));

  test('sees their space, bookings, groups and notifications', async ({ page }) => {
    for (const path of [
      '/me',
      '/bookings',
      '/groups',
      '/connections',
      '/notifications',
      '/settings',
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expectNoRawKeys(page);
      await expectNoHorizontalScroll(page);
    }
  });
});

test.describe('signed in as a player who books', () => {
  test.use(as('booker'));

  test('books a pitch for tomorrow and cancels it', async ({ page }, testInfo) => {
    await page.goto('/venues');
    await page.locator('main a[href^="/venues/"]').first().click();
    await page.getByRole('link', { name: /Demain/ }).click();
    await expect(page.getByRole('link', { name: /Demain/ })).toHaveAttribute(
      'aria-current',
      'date',
    );
    await page.waitForLoadState('networkidle');

    // Projects run in parallel, so each one takes a different free slot.
    const free = page.locator('button[aria-pressed]:not([disabled])');
    const offset = testInfo.project.name === 'mobile' ? 2 : 1;
    test.skip((await free.count()) < offset, 'Not enough free slots left tomorrow');
    const slot = free.nth((await free.count()) - offset);
    await slot.click();
    await expect(slot).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Confirmer la réservation' }).click();

    await expect(page).toHaveURL(/\/bookings\/[\w-]+/);
    await expect(page.getByText('Ta réservation est confirmée.')).toBeVisible();

    await page.getByRole('button', { name: 'Annuler la réservation' }).click();
    await page.getByRole('button', { name: 'Oui, annuler' }).click();
    await expect(page.getByText('La réservation est annulée.')).toBeVisible();
  });
});
