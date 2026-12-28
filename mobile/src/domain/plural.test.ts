import { expect, it } from 'vitest';
import { pluralRule } from './plural';

it.each(['fr-MA', 'en-GB', 'ar-MA', 'es-ES'])('counts in %s like Unicode says', (locale) => {
  const rules = new Intl.PluralRules(locale);
  for (const n of [...Array(230).keys(), 1000, 1002, 1_000_000, 2_000_000]) {
    expect(pluralRule(locale, n), `${n}`).toBe(rules.select(n));
  }
});
