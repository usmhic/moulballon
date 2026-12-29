import { expect, type Page } from '@playwright/test';

/** Cookies saved by auth.setup.ts for a demo account. */
export const as = (name: 'player' | 'booker' | 'owner' | 'admin') => ({
  storageState: `e2e/.auth/${name}.json`,
});

/** Password of every account created by `moulballon seed`. */
export const DEMO_PASSWORD = 'demo-password';

export async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Fails when a translation key leaks into the page instead of its text. */
export async function expectNoRawKeys(page: Page) {
  const text = await page.locator('body').innerText();
  const leaked = text.match(
    /\b(?:nav|common|home|games?|venues?|auth|errors?|owner|groups?|booking|me|settings|admin|workspace|role)\.[a-zA-Z_.]+\b/g,
  );
  expect(leaked ?? []).toEqual([]);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}
