import { describe, expect, it } from 'vitest';
import { homeFor, modeFor } from './mode';

describe('where the app opens', () => {
  it('asks first what brings someone here', () => {
    expect(homeFor(null, undefined)).toBe('welcome');
  });

  it('shows the games to players, and to admins, whose panel is on the website', () => {
    expect(homeFor(modeFor('player'), 'player')).toBe('(tabs)');
    expect(homeFor(modeFor('admin'), 'admin')).toBe('(tabs)');
  });

  it('shows owners their venues, unless they came to play', () => {
    expect(homeFor(modeFor('owner'), 'owner')).toBe('owner/(tabs)');
    expect(homeFor('play', 'owner')).toBe('(tabs)');
  });

  it('never shows the pages of an owner to someone who is not one', () => {
    expect(homeFor('own', undefined)).toBe('(tabs)');
    expect(homeFor('own', 'player')).toBe('(tabs)');
  });
});
