import { describe, expect, it } from 'vitest';
import type { VenueDetail } from './api/types.js';
import { nextVenueStep, publishable, venueProgress } from './venue-steps.js';

const venue = (parts: Partial<Record<'pitches' | 'hours' | 'photos', number>>, status = 'draft') =>
  ({
    status,
    pitches: Array.from({ length: parts.pitches ?? 0 }, () => ({ active: true })),
    hours: Array.from({ length: parts.hours ?? 0 }, () => ({})),
    photos: Array.from({ length: parts.photos ?? 0 }, () => ({})),
  }) as unknown as VenueDetail;

describe('the steps to put a venue online', () => {
  it('start with its name and address', () => {
    expect(nextVenueStep(null)).toBe('details');
  });
  it('follow in order', () => {
    expect(nextVenueStep(venue({}))).toBe('pitches');
    expect(nextVenueStep(venue({ pitches: 1 }))).toBe('hours');
    expect(nextVenueStep(venue({ pitches: 1, hours: 7 }))).toBe('photos');
    expect(nextVenueStep(venue({ pitches: 1, hours: 7, photos: 2 }))).toBe('publish');
  });
  it('are over once it is published, with or without photos', () => {
    expect(nextVenueStep(venue({ pitches: 1, hours: 7 }, 'published'))).toBeNull();
  });
  it('do not count a pitch that is closed', () => {
    const v = venue({ pitches: 1, hours: 7 });
    v.pitches[0]!.active = false;
    expect(venueProgress(v).pitches).toBe(false);
    expect(publishable(v)).toBe(false);
  });
  it('let a venue without photos go online', () => {
    expect(publishable(venue({ pitches: 1, hours: 7 }))).toBe(true);
  });
});
