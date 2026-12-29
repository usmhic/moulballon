import type { VenueDetail } from './api/types.js';

/** What an owner does to put a venue online, in order. Photos help but nothing waits for them. */
export const venueSteps = ['details', 'pitches', 'hours', 'photos', 'publish'] as const;
export type VenueStep = (typeof venueSteps)[number];

type Progress = Pick<VenueDetail, 'status' | 'pitches' | 'hours' | 'photos'>;

/** Which steps are done; before the venue exists, none of them. */
export function venueProgress(v: Progress | null): Record<VenueStep, boolean> {
  return {
    details: v !== null,
    pitches: v?.pitches.some((p) => p.active) ?? false,
    hours: (v?.hours.length ?? 0) > 0,
    photos: (v?.photos.length ?? 0) > 0,
    publish: v?.status === 'published',
  };
}

/** The first step that is left to do, or null once players can book. */
export function nextVenueStep(v: Progress | null): VenueStep | null {
  const done = venueProgress(v);
  return done.publish ? null : venueSteps.find((s) => !done[s])!;
}

/** Whether nothing that players need is missing. */
export function publishable(v: Progress): boolean {
  const done = venueProgress(v);
  return done.pitches && done.hours;
}
