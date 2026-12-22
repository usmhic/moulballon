import { getContext, setContext } from 'svelte';
import { fr, type Message, type MessageKey, type Messages } from './fr.js';
import { en } from './en.js';
import { ar } from './ar.js';
import { es } from './es.js';
import { intl } from '../format.js';

export type { Message, MessageKey, Messages };

/** Supported languages; French is the default and the reference dictionary. */
export const locales = ['fr', 'en', 'ar', 'es'] as const;
export type Locale = (typeof locales)[number];

/** Messages for each language. */
export const dictionaries: Record<Locale, Messages> = { fr, en, ar, es };
/** Each language's name in that language, for the language picker. */
export const localeNames: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
  ar: 'العربية',
  es: 'Español',
};

/** Narrows a value to a supported locale. */
export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (locales as readonly string[]).includes(v);
}

/** Picks the best locale from an Accept-Language header. */
export function negotiate(header: string | null): Locale {
  for (const part of (header ?? '').split(',')) {
    const tag = part.split(';')[0]!.trim().slice(0, 2).toLowerCase();
    if (isLocale(tag)) return tag;
  }
  return 'fr';
}

export type Translate = (
  key: MessageKey | (string & {}),
  params?: Record<string, string | number>,
) => string;

const translators = new Map<Locale, Translate>();

/**
 * Returns the translate function for a locale. Missing keys fall back to
 * French, then to the key itself. `{name}` placeholders are replaced from
 * `params`, and plural messages pick their form from `params.n`.
 */
export function translator(locale: Locale): Translate {
  const cached = translators.get(locale);
  if (cached) return cached;
  const dict = dictionaries[locale] as Record<string, Message>;
  const fallback = fr as Record<string, Message>;
  const plural = new Intl.PluralRules(intl(locale));
  const t: Translate = (key, params) => {
    const message = dict[key] ?? fallback[key];
    if (message === undefined) return key;
    let s: string;
    if (typeof message === 'string') {
      s = message;
    } else {
      const n = Number(params?.n ?? 0);
      s = message[plural.select(n)] ?? message.other;
    }
    if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
  translators.set(locale, t);
  return t;
}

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

/** Translates an API error code, falling back to the API message. */
export function errorMessage(
  t: Translate,
  code: string | undefined,
  message: string | undefined,
): string {
  if (code) {
    const k = `errors.${code}`;
    const s = t(k);
    if (s !== k) return s;
  }
  return message ?? t('errors.generic');
}
