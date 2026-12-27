import { describe, expect, it } from 'vitest';
import {
  time,
  moroccoZone,
  addDays,
  cityName,
  initials,
  localDate,
  localInput,
  money,
  weekdayName,
  casablancaToUtc,
} from './format.js';

describe('money', () => {
  it('shows whole dirhams without decimals', () => {
    expect(money(35000, 'en')).toMatch(/350/);
    expect(money(35000, 'en')).not.toMatch(/\.00/);
  });

  it('keeps cents when there are some', () => {
    expect(money(1250, 'en')).toMatch(/12\.50/);
  });

  it('treats a missing amount as zero', () => {
    expect(money(null, 'en')).toMatch(/0/);
  });
});

describe('dates in Casablanca', () => {
  it('gives the civil date in Morocco, not in UTC', () => {
    // 23:30 UTC on 1 July is already 2 July in Casablanca (UTC+1 outside Ramadan).
    expect(localDate('2026-07-01T23:30:00Z')).toBe('2026-07-02');
  });

  it('formats datetime-local values', () => {
    expect(localInput('2026-07-01T19:00:00Z')).toBe('2026-07-01T20:00');
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('names weekdays from 0 = Sunday', () => {
    expect(weekdayName(0, 'en')).toBe('Sunday');
    expect(weekdayName(1, 'fr')).toBe('lundi');
  });
});

describe('moroccoZone', () => {
  it('does not trust old time zone data after the change of September 2026', () => {
    expect(moroccoZone('2026-09-20T00:59:59Z')).toBe('Africa/Casablanca');
    expect(moroccoZone('2026-09-20T01:00:00Z')).toBe('UTC');
    expect(time('2026-12-28T20:00:00Z', 'fr')).toBe('20:00');
    expect(casablancaToUtc('2026-12-28T20:00')).toBe('2026-12-28T20:00:00.000Z');
    expect(localInput('2026-12-28T20:00:00Z')).toBe('2026-12-28T20:00');
  });
});

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('yassine el amrani')).toBe('YE');
    expect(initials('  Salma ')).toBe('S');
  });
});

describe('cityName', () => {
  const tangier = { name: 'Tangier', nameFr: 'Tanger', nameAr: 'طنجة' };

  it('uses the name in the reader’s language', () => {
    expect(cityName(tangier, 'en')).toBe('Tangier');
    expect(cityName(tangier, 'fr')).toBe('Tanger');
    expect(cityName(tangier, 'ar')).toBe('طنجة');
    expect(cityName(tangier, 'es')).toBe(tangier.nameFr);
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
