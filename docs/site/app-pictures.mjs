// Turns the mobile app's pictures (shots/<language>/phone-*.png) into the ones the site shows:
// 780 by 1688 in WebP. Then removes the originals.
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const shots = new URL('shots/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
for (const file of await readdir(shots, { recursive: true })) {
  if (!file.endsWith('.png')) continue;
  const source = new URL(file, shots);
  const data = await page.evaluate(
    async (png) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: 780, height: 1688 });
      const context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high';
      // Phones differ a little in height: keep the width, and take what is too much out of the empty
      // space between the status bar and the title.
      const height = (780 * image.height) / image.width;
      context.drawImage(image, 0, 1688 - height, 780, height);
      const bar = (72 * image.width) / 780;
      context.drawImage(image, 0, 0, image.width, bar, 0, 0, 780, 72);
      return canvas.toDataURL('image/webp', 0.82).split(',')[1];
    },
    await readFile(source, 'base64'),
  );
  await writeFile(new URL(file.replace(/png$/, 'webp'), shots), data, 'base64');
  await rm(source);
  console.info(file);
}
await browser.close();
