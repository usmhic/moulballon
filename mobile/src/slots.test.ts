import { expect, it } from 'vitest';
import { freeInARow, priceOf } from './slots';

const slots = [true, true, false, true, true, true, true].map((available, i) => ({
  startsAt: `s${i}`,
  endsAt: `s${i + 1}`,
  available,
  priceCents: i < 4 ? 30000 : 40000,
}));

it('stops at the first taken slot, and after three', () => {
  expect(freeInARow(slots, 's0')).toBe(2);
  expect(freeInARow(slots, 's1')).toBe(1);
  expect(freeInARow(slots, 's2')).toBe(0);
  expect(freeInARow(slots, 's3')).toBe(3);
  expect(freeInARow(slots, 's6')).toBe(1);
  expect(freeInARow(slots, null)).toBe(0);
});

it('adds up the price of each slot', () => {
  expect(priceOf(slots, 's3', 2)).toBe(70000);
  expect(priceOf(slots, 'gone', 2)).toBe(0);
});
