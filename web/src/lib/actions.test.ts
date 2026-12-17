import { describe, expect, it } from 'vitest';
import { actionUrl } from './actions.js';

describe('actionUrl', () => {
  it('keeps the query string', () => {
    expect(actionUrl(new URL('http://x/venues/1?tab=photos&date=2026-07-01'), 'upload')).toBe(
      '?tab=photos&date=2026-07-01&/upload',
    );
  });
  it('works without a query string', () => {
    expect(actionUrl(new URL('http://x/venues/1'), 'upload')).toBe('?/upload');
  });
  it('drops a previous action', () => {
    expect(actionUrl(new URL('http://x/venues/1?tab=photos&/upload'), 'deletePhoto')).toBe(
      '?tab=photos&/deletePhoto',
    );
  });
  it('encodes values', () => {
    expect(actionUrl(new URL('http://x/players?q=a%26b'), 'connect')).toBe('?q=a%26b&/connect');
  });
});
