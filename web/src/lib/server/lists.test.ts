import { describe, expect, it } from 'vitest';
import { choice, listQuery } from './lists.js';

const at = (search: string) => new URL(`https://moulballon.test/admin/people${search}`);

describe('listQuery', () => {
  it('starts at the beginning without filters', () => {
    expect(listQuery(at(''))).toEqual({ q: undefined, limit: 30, offset: 0 });
  });
  it('reads the search words and the place', () => {
    expect(listQuery(at('?q=%20salma%20&offset=60'))).toMatchObject({ q: 'salma', offset: 60 });
  });
  it('ignores a place that makes no sense', () => {
    for (const offset of ['-5', 'abc', ''])
      expect(listQuery(at(`?offset=${offset}`)).offset).toBe(0);
  });
});

describe('choice', () => {
  it('only takes values the list knows', () => {
    expect(choice(at('?role=owner'), 'role', ['player', 'owner'])).toBe('owner');
    expect(choice(at('?role=king'), 'role', ['player', 'owner'])).toBeUndefined();
  });
});
