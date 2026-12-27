import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const dir = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: { alias: { '@': dir('./src'), '#lib': dir('../web/src/lib') } },
  test: { include: ['src/**/*.test.ts'] },
});
