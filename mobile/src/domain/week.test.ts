import { describe, expect, it } from 'vitest';
import { closingAt, longEnough, toClock, toHours, weekOf } from './week';

const friday = { weekday: 5, opensAt: '15:00', closesAt: '24:00' };

describe('the week of a venue', () => {
  it('starts on Monday, open every day until the owner says otherwise', () => {
    const week = weekOf([]);
    expect(week.map((day) => day.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(week.every((day) => day.open)).toBe(true);
    expect(toHours(week)).toHaveLength(7);
  });

  it('keeps the days that are closed closed', () => {
    const week = weekOf([friday]);
    expect(week.filter((day) => day.open).map((day) => day.weekday)).toEqual([5]);
    expect(toHours(week)).toEqual([friday]);
  });

  it('wants room for one booking a day, and nothing of a day that is closed', () => {
    const day = { weekday: 1, open: true, opensAt: '20:00', closesAt: '20:30' };
    expect(longEnough(day)).toBe(false);
    expect(longEnough({ ...day, closesAt: '21:00' })).toBe(true);
    expect(longEnough({ ...day, open: false })).toBe(true);
  });

  it('closes at midnight, not when the day starts', () => {
    expect(closingAt('00:00')).toBe('24:00');
    expect(closingAt('23:30')).toBe('23:30');
    expect(toClock('24:00')).toBe('00:00');
  });
});
