import { expect, it } from 'vitest';
import { locales } from '#lib/i18n/translate.js';
import { appMessages } from './messages';

it.each(locales)('has every text of the app in %s', (locale) => {
  expect(Object.keys(appMessages[locale])).toEqual(Object.keys(appMessages.fr));
  for (const text of Object.values(appMessages[locale])) expect(text.trim()).not.toBe('');
});
