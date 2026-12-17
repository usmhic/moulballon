// See https://svelte.dev/docs/kit/types#app.d.ts
import type { User } from '#lib/api/types.js';
import type { Locale } from '#lib/i18n/index.js';

declare global {
  namespace App {
    interface Error {
      code?: string;
    }
    interface Locals {
      user: User | null;
      token: string | null;
      locale: Locale;
    }
  }
}

export {};
