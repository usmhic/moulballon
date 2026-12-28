// Draws the app's icons in assets/ from the logo files in brand/.
//
//   pnpm --dir mobile icons
//
// Run it after changing a file in brand/. It needs the Chromium that
// `pnpm exec playwright install chromium` installs, or the one CHROMIUM_PATH names.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const brand = fileURLToPath(new URL('../../brand/', import.meta.url));
const out = fileURLToPath(new URL('../assets/', import.meta.url));
const read = (name) => readFile(`${brand}${name}.svg`, 'utf8');
const [icon, mark] = await Promise.all(['icon', 'mark'].map(read));
const background = icon.match(/<rect[^>]* fill="(#[0-9a-f]{6})"/)[1];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });

async function draw(svg, file, { fill = 'transparent', scale = 1, size = 1024, height = size }) {
  const page = await browser.newPage({ viewport: { width: size, height } });
  await page.setContent(
    `<style>body{margin:0;background:${fill}}svg{display:block;width:100vw;height:100vh;transform:scale(${scale})}</style>${svg}`,
  );
  await page.screenshot({ path: out + file, omitBackground: fill === 'transparent' });
  await page.close();
  console.log(`mobile/assets/${file}`);
}

const oneColour = mark.replaceAll('#ff7a2f', '#fff');

// The App Store wants a full square without transparency; the phones round it.
await draw(mark, 'icon.png', { fill: background });
// iPhones with dark or tinted icons put their own dark ground behind these.
await draw(mark, 'icon-dark.png', {});
await draw(oneColour, 'icon-tinted.png', { fill: '#000' });
// Android crops up to a third of these: the ball stays inside the safe circle.
await draw(mark, 'adaptive-icon.png', { scale: 0.78 });
await draw(oneColour, 'monochrome-icon.png', { scale: 0.78 });
await draw(mark, 'mark.png', { size: 512 });
// The logo inside the app, sharp up to 64 points high on every screen.
for (const name of ['logo', 'logo-dark', 'logo-ar', 'logo-ar-dark']) {
  const svg = await read(name);
  const [, width, height] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  await draw(svg, `${name}.png`, { size: Math.round((192 * width) / height), height: 192 });
}
await browser.close();
