import { describe, expect, it } from 'vitest';
import { localInput } from '../format.js';
import { all, bool, casablancaToUtc, cents, int, optStr, safeNext, str } from './forms.js';

const form = (entries: [string, string][]) => {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
};

describe('form readers', () => {
  const fd = form([
    ['name', '  Five du jeudi  '],
    ['empty', ' '],
    ['players', '10'],
    ['price', '150,50'],
    ['lit', 'on'],
    ['tag', 'a'],
    ['tag', ''],
    ['tag', 'b'],
  ]);

  it('trims strings and turns blanks into undefined', () => {
    expect(str(fd, 'name')).toBe('Five du jeudi');
    expect(optStr(fd, 'empty')).toBeUndefined();
    expect(str(fd, 'missing')).toBe('');
  });

  it('reads numbers, money and checkboxes', () => {
    expect(int(fd, 'players')).toBe(10);
    expect(int(fd, 'name')).toBeUndefined();
    expect(cents(fd, 'price')).toBe(15050);
    expect(bool(fd, 'lit')).toBe(true);
    expect(bool(fd, 'missing')).toBe(false);
  });

  it('collects repeated fields without blanks', () => {
    expect(all(fd, 'tag')).toEqual(['a', 'b']);
  });
});

describe('casablancaToUtc', () => {
  it('converts Moroccan wall-clock time to UTC', () => {
    expect(casablancaToUtc('2026-07-01T20:00')).toBe('2026-07-01T19:00:00.000Z');
  });

  it('round-trips with localInput all year, Ramadan included', () => {
    for (let month = 0; month < 12; month++) {
      const instant = new Date(Date.UTC(2026, month, 15, 18, 30)).toISOString();
      expect(casablancaToUtc(localInput(instant))).toBe(instant);
    }
  });
});

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/games?day=today')).toBe('/games?day=today');
  });

  it('rejects other sites', () => {
    expect(safeNext('https://evil.example')).toBe('/');
    expect(safeNext('//evil.example')).toBe('/');
    expect(safeNext('/\\evil.example')).toBe('/');
    expect(safeNext(null, '/me')).toBe('/me');
  });
});
