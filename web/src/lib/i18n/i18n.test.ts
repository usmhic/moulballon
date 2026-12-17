import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  dictionaries,
  errorMessage,
  locales,
  negotiate,
  translator,
  type Message,
} from './index.js';
import { fr } from './fr.js';

const placeholders = (m: Message) =>
  new Set(
    (typeof m === 'string' ? [m] : Object.values(m)).flatMap((s) =>
      [...(s ?? '').matchAll(/\{(\w+)\}/g)].map((x) => x[1]),
    ),
  );

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(svelte|ts)$/.test(name) && !name.endsWith('.test.ts') ? [path] : [];
  });
}

describe('dictionaries', () => {
  const keys = Object.keys(fr).sort();

  it.each(locales)('%s has exactly the reference keys', (locale) => {
    expect(Object.keys(dictionaries[locale]).sort()).toEqual(keys);
  });

  it.each(locales)('%s has no empty messages and every plural has an "other" form', (locale) => {
    for (const [key, m] of Object.entries(dictionaries[locale])) {
      if (typeof m === 'string') expect(m.trim(), key).not.toBe('');
      else expect(m.other, key).toBeTruthy();
    }
  });

  it.each(locales)('%s only uses placeholders the reference message provides', (locale) => {
    for (const [key, m] of Object.entries(dictionaries[locale])) {
      const allowed = placeholders(fr[key as keyof typeof fr]);
      for (const p of placeholders(m)) expect(allowed, `${locale} ${key} {${p}}`).toContain(p);
    }
  });

  it('contains every literal key used in the source', () => {
    const root = join(import.meta.dirname, '..', '..');
    const missing = new Set<string>();
    for (const file of sourceFiles(root)) {
      if (file.includes(`${join('lib', 'i18n')}`)) continue;
      const src = readFileSync(file, 'utf8');
      for (const [, key] of src.matchAll(/\bt\(\s*'([a-zA-Z][\w.]*)'/g)) {
        if (!(key in fr)) missing.add(`${key} (${file.slice(root.length + 1)})`);
      }
    }
    expect([...missing]).toEqual([]);
  });
});

describe('translator', () => {
  it('replaces placeholders', () => {
    expect(translator('en')('me.hello', { name: 'Salma' })).toBe('Hi Salma');
  });

  it('picks the plural form for the locale', () => {
    expect(translator('fr')('groups.members', { n: 1 })).toBe('1 membre');
    expect(translator('fr')('groups.members', { n: 4 })).toBe('4 membres');
    expect(translator('en')('game.spotsLeft', { n: 1 })).toBe('1 spot left');
    expect(translator('ar')('groups.members', { n: 2 })).toBe('عضوان');
    expect(translator('ar')('groups.members', { n: 5 })).toBe('5 أعضاء');
    expect(translator('ar')('groups.members', { n: 11 })).toBe('11 عضوًا');
  });

  it('falls back to the key when it is unknown', () => {
    expect(translator('en')('does.not.exist')).toBe('does.not.exist');
  });
});

describe('errorMessage', () => {
  const t = translator('en');

  it('translates known API error codes', () => {
    expect(errorMessage(t, 'slot_taken', 'raw')).toBe('This slot was just booked by someone else.');
  });

  it('falls back to the API message, then to a generic one', () => {
    expect(errorMessage(t, 'brand_new_code', 'From the API')).toBe('From the API');
    expect(errorMessage(t, undefined, undefined)).toBe('Something went wrong. Please try again.');
  });
});

describe('negotiate', () => {
  it('picks the first supported language', () => {
    expect(negotiate('de-DE,ar;q=0.8,en;q=0.5')).toBe('ar');
    expect(negotiate(null)).toBe('fr');
  });
});
