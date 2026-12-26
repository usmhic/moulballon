import { expect, test } from 'vitest';
import { locales } from '#lib/i18n/index.js';
import { offlinePage } from './offline.js';

test('the offline page speaks the language of the app and loads nothing', () => {
  for (const locale of locales) {
    const html = offlinePage(locale);
    expect(html).toContain(`<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">`);
    expect(html).not.toMatch(/offline\.title|offline\.text|common\.retry/);
    expect(html).not.toMatch(/(src|href)=/);
  }
});
