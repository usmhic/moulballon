import { getContext, setContext } from 'svelte';
import { fr, type Messages } from './fr.js';
import { en } from './en.js';
import { ar } from './ar.js';

export const locales = ['fr', 'en', 'ar'] as const;
export type Locale = (typeof locales)[number];
export type MessageKey = keyof Messages;

export const dictionaries: Record<Locale, Messages> = { fr, en, ar };
export const localeNames: Record<Locale, string> = { fr: 'Français', en: 'English', ar: 'العربية' };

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

export type Translate = (key: MessageKey | (string & {}), params?: Record<string, string | number>) => string;

export function translator(locale: Locale): Translate {
	const dict = dictionaries[locale] as Record<string, string>;
	const fallback = fr as Record<string, string>;
	return (key, params) => {
		let s = dict[key] ?? fallback[key] ?? key;
		if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
		return s;
	};
}

export interface I18n {
	locale: Locale;
	dir: 'ltr' | 'rtl';
	t: Translate;
}

const KEY = Symbol('i18n');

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
		}
	};
	setContext(KEY, ctx);
	return ctx;
}

export function useI18n(): I18n {
	return getContext<I18n>(KEY);
}

/** Translates an API error code, falling back to the API message. */
export function errorMessage(t: Translate, code: string | undefined, message: string | undefined): string {
	if (code) {
		const k = `errors.${code}`;
		const s = t(k);
		if (s !== k) return s;
	}
	return message ?? t('errors.generic');
}
