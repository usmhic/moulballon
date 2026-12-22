import { describe, expect, it } from 'vitest';
import { chosenCity, cityCentre, DEFAULT_CITY_ID } from './cities.js';

const cities = [
  { id: 'casablanca', lat: 33.57, lng: -7.59 },
  { id: 'tangier', lat: 35.76, lng: -5.83 },
];

describe('chosenCity', () => {
  it('uses the city in the address', () => {
    expect(chosenCity('tangier', 'rabat')).toBe('tangier');
  });
  it('lists every city for "all" or an empty value', () => {
    expect(chosenCity('all', 'rabat')).toBeUndefined();
    expect(chosenCity('', 'rabat')).toBeUndefined();
  });
  it('falls back to the player’s city, then to every city', () => {
    expect(chosenCity(null, 'rabat')).toBe('rabat');
    expect(chosenCity(null, null)).toBeUndefined();
  });
});

describe('cityCentre', () => {
  it('finds the city, then the default city', () => {
    expect(cityCentre(cities, 'tangier')).toEqual({ lat: 35.76, lng: -5.83 });
    expect(cityCentre(cities, 'nowhere')).toEqual({ lat: 33.57, lng: -7.59 });
    expect(DEFAULT_CITY_ID).toBe('casablanca');
  });
  it('still answers with no cities', () => {
    expect(cityCentre([], null).lat).toBeCloseTo(33.57, 1);
  });
});
