// Draws the icons in web/static from the logo files in brand/.
//
//   pnpm --dir web icons
//
// Run it after changing brand/icon.svg, brand/mark.svg or brand/social.svg. It needs the Chromium
// that `pnpm exec playwright install chromium` installs.
import { copyFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const brand = fileURLToPath(new URL('../../brand/', import.meta.url));
const out = fileURLToPath(new URL('../static/', import.meta.url));
const [icon, mark, social] = await Promise.all(
  ['icon', 'mark', 'social'].map((name) => readFile(`${brand}${name}.svg`, 'utf8')),
);
const background = icon.match(/<rect[^>]* fill="(#[0-9a-f]{6})"/)[1];

const browser = await chromium.launch();

async function draw(svg, file, { width, height = width, fill = 'transparent', scale = 1 }) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(
    `<style>body{margin:0;background:${fill}}svg{display:block;width:100vw;height:100vh;transform:scale(${scale})}</style>${svg}`,
  );
  await page.screenshot({ path: out + file, omitBackground: true });
  await page.close();
  console.log(`web/static/${file}`);
}

await copyFile(`${brand}icon.svg`, `${out}favicon.svg`);
await draw(icon, 'icon-192.png', { width: 192 });
await draw(icon, 'icon-512.png', { width: 512 });
// iOS and Android crop these themselves: a full square, with the ball inside the safe zone.
await draw(mark, 'apple-touch-icon.png', { width: 180, fill: background });
await draw(mark, 'icon-maskable-512.png', { width: 512, fill: background, scale: 0.92 });
await draw(social, 'social.png', { width: 1200, height: 630 });
await browser.close();
