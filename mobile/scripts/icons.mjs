// Draws the app's icons in assets/ from the logo files in brand/.
//
//   pnpm --dir mobile icons
//
// Run it after changing brand/icon.svg or brand/mark.svg. It needs the Chromium that
// `pnpm exec playwright install chromium` installs.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const brand = fileURLToPath(new URL('../../brand/', import.meta.url));
const out = fileURLToPath(new URL('../assets/', import.meta.url));
const [icon, mark] = await Promise.all(
  ['icon', 'mark'].map((name) => readFile(`${brand}${name}.svg`, 'utf8')),
);
const background = icon.match(/<rect[^>]* fill="(#[0-9a-f]{6})"/)[1];

const browser = await chromium.launch();

async function draw(svg, file, { fill = 'transparent', scale = 1, size = 1024 }) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>body{margin:0;background:${fill}}svg{display:block;width:100vw;height:100vh;transform:scale(${scale})}</style>${svg}`,
  );
  await page.screenshot({ path: out + file, omitBackground: fill === 'transparent' });
  await page.close();
  console.log(`mobile/assets/${file}`);
}

// The App Store wants a full square without transparency; the phones round it.
await draw(mark, 'icon.png', { fill: background });
// Android crops up to a third of these: the ball stays inside the safe circle.
await draw(mark, 'adaptive-icon.png', { scale: 0.78 });
await draw(mark.replaceAll('#ff7a2f', '#fff'), 'monochrome-icon.png', { scale: 0.78 });
await draw(mark, 'mark.png', { size: 512 });
await browser.close();
