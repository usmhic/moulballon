type Rule = Intl.LDMLPluralRule;

/** The plural form of a whole number in the app's languages, as Unicode's CLDR defines them. */
export function pluralRule(locale: string, n: number): Rule {
  switch (locale.slice(0, 2)) {
    case 'ar': {
      const rest = n % 100;
      if (n === 0) return 'zero';
      if (n === 1) return 'one';
      if (n === 2) return 'two';
      if (rest >= 3 && rest <= 10) return 'few';
      return rest >= 11 ? 'many' : 'other';
    }
    case 'fr':
      if (n === 0 || n === 1) return 'one';
      return n % 1_000_000 === 0 ? 'many' : 'other';
    case 'es':
      if (n === 1) return 'one';
      return n !== 0 && n % 1_000_000 === 0 ? 'many' : 'other';
    default:
      return n === 1 ? 'one' : 'other';
  }
}

/** The JavaScript engine of the phones has no `Intl.PluralRules`, which the web app's texts use. */
export function installPluralRules(): void {
  if (typeof Intl.PluralRules === 'function') return;
  class PluralRules {
    constructor(private readonly locale: string) {}
    select(n: number): Rule {
      return pluralRule(this.locale, n);
    }
  }
  Object.defineProperty(Intl, 'PluralRules', { value: PluralRules, configurable: true });
}
