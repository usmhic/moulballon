import { describe, expect, it } from 'vitest';
import {
  newPitch,
  newVenue,
  pitchProblems,
  toPitchInput,
  toVenueInput,
  venueProblems,
} from './venue-draft';

const centre = { lat: 35.77, lng: -5.8 };

describe('a venue', () => {
  const draft = { ...newVenue('tangier'), name: ' Corniche ', address: ' 1, avenue ' };

  it('stands in the middle of its city until the owner says where', () => {
    expect(toVenueInput(draft, centre)).toMatchObject({ name: 'Corniche', ...centre });
    const position = { lat: 35.8, lng: -5.7 };
    expect(toVenueInput({ ...draft, position }, centre)).toMatchObject(position);
    expect(toVenueInput(draft, centre)).not.toHaveProperty('position');
  });

  it('needs a name and an address', () => {
    expect(venueProblems(newVenue(null))).toEqual({ name: 'required', address: 'required' });
    expect(venueProblems({ ...draft, name: 'AB' }).name).toBe('too_short');
    expect(Object.values(venueProblems(draft)).filter(Boolean)).toEqual([]);
  });
});

describe('a pitch', () => {
  const draft = { ...newPitch(), name: 'Terrain A', price: '300,50' };

  it('has a price per hour in cents', () => {
    expect(toPitchInput(draft, false).pricePerHourCents).toBe(30050);
  });

  it('says nothing about being open when it is new, which the API refuses', () => {
    expect(toPitchInput(draft, true)).not.toHaveProperty('active');
    expect(toPitchInput({ ...draft, active: false }, false).active).toBe(false);
  });

  it('needs a price, which may be nothing', () => {
    expect(pitchProblems(draft).price).toBeUndefined();
    expect(pitchProblems({ ...draft, price: '' }).price).toBe('required');
    expect(pitchProblems({ ...draft, price: '0' }).price).toBeUndefined();
    expect(pitchProblems({ ...draft, price: 'abc' }).price).toBe('invalid');
  });
});
