import { describe, expect, it } from 'vitest';
import { niceCeiling } from './scale.js';

describe('niceCeiling', () => {
  it.each([
    [0, 2],
    [1, 2],
    [3, 4],
    [10, 10],
    [11, 20],
    [67, 80],
    [81, 100],
    [420, 500],
  ])('%i fits under %i', (value, top) => expect(niceCeiling(value)).toBe(top));

  it('always has a whole number in the middle', () => {
    for (let n = 0; n < 2000; n++) expect(niceCeiling(n) % 2).toBe(0);
  });
});
