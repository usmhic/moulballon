import { describe, expect, it } from 'vitest';
import { pageAt } from './paging.js';

describe('pageAt', () => {
  it('keeps the filters', () => {
    expect(pageAt({ search: '?q=salma&role=owner' }, 30)).toBe('?q=salma&role=owner&offset=30');
  });
  it('goes back to the first page without an offset', () => {
    expect(pageAt({ search: '?role=owner&offset=30' }, 0)).toBe('?role=owner');
  });
});
