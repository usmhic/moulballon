import { getContext, setContext } from 'svelte';
import { translator, type Locale, type Translate } from './translate.js';

export * from './translate.js';

export interface I18n {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  t: Translate;
}

const KEY = Symbol('i18n');

/** A fixed translator for one locale, for code outside components. */
export function createI18n(locale: Locale): I18n {
  return { locale, dir: locale === 'ar' ? 'rtl' : 'ltr', t: translator(locale) };
}

/** Called once by the root layout. */
export function provideI18n(get: () => Locale) {
  const ctx = {
    get locale() {
      return get();
    },
    get dir() {
      return get() === 'ar' ? ('rtl' as const) : ('ltr' as const);
    },
    get t() {
      return translator(get());
    },
  };
  setContext(KEY, ctx);
  return ctx;
}

/** The translator provided by the root layout, for components. */
export function useI18n(): I18n {
  return getContext<I18n>(KEY);
}
