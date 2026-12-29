import { expect, it } from 'vitest';
import { toCents } from './money';

it.each([
  ['', 0],
  ['30', 3000],
  ['30,5', 3050],
  [' 150.50 ', 15050],
  ['٣٠٫٥', 3050],
])('reads %j as %i cents', (typed, cents) => expect(toCents(typed)).toBe(cents));

it.each(['abc', '-5', '1.234', '1,2,3'])('refuses %j', (typed) =>
  expect(toCents(typed)).toBeUndefined(),
);
