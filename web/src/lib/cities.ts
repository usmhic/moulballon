/**
 * Defaults for places, used wherever the page does not yet know which city
 * the visitor is in. Moul Ballon covers every active city in the API's list;
 * nothing here limits it to one of them.
 */

/** The city a form starts on when the visitor has none: Casablanca, the largest. */
export const DEFAULT_CITY_ID = 'casablanca';

/** A map view that shows the whole of Morocco. */
export const COUNTRY_VIEW = { lat: 31.8, lng: -7.1, zoom: 4.6 } as const;

type Place = { id: string; lat: number; lng: number };

/**
 * The centre of the city with this id, or of the default city, as a starting
 * point for a map marker.
 */
export function cityCentre(cities: readonly Place[], id?: string | null) {
  const c =
    cities.find((x) => x.id === id) ?? cities.find((x) => x.id === DEFAULT_CITY_ID) ?? cities[0];
  return c ? { lat: c.lat, lng: c.lng } : { lat: 33.5731, lng: -7.5898 };
}

/**
 * The city to list games or venues for. `city=all` (or an empty value) in the
 * address means every city; no `city` at all means the signed-in player's own
 * city, or every city for a visitor.
 */
export function chosenCity(param: string | null, userCityId?: string | null): string | undefined {
  if (param === null) return userCityId ?? undefined;
  if (param === '' || param === 'all') return undefined;
  return param;
}
