import { test as setup } from '@playwright/test';
import { login } from './helpers.js';

// Sign each demo account in once and reuse the cookies in every test, so the
// suite stays well under the API's sign-in rate limit.
const accounts = {
  player: 'yassine@moulballon.test',
  booker: 'salma@moulballon.test',
  owner: 'owner@moulballon.test',
  admin: 'admin@moulballon.test',
};

for (const [name, email] of Object.entries(accounts)) {
  setup(`sign in as ${name}`, async ({ page }) => {
    await login(page, email);
    await page.context().storageState({ path: `e2e/.auth/${name}.json` });
  });
}
