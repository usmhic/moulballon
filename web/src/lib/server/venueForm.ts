import type { components } from '#lib/api/schema.js';
import { all, num, str } from './forms.js';

type S = components['schemas'];

/** Reads the venue details form shared by the create and edit pages. */
export function venueInput(fd: FormData): S['VenueInput'] {
  return {
    name: str(fd, 'name'),
    description: str(fd, 'description'),
    address: str(fd, 'address'),
    cityId: str(fd, 'cityId'),
    lat: num(fd, 'lat'),
    lng: num(fd, 'lng'),
    phone: str(fd, 'phone'),
    amenities: all(fd, 'amenities') as S['Amenity'][],
  };
}
