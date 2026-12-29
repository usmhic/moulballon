import type { components } from '#lib/api/schema.js';
import type { Pitch, Venue } from '#lib/api/types.js';
import { DEFAULT_CITY_ID } from '#lib/cities.js';
import { toCents } from './money';

export type VenueInput = components['schemas']['VenueInput'];
export type PitchInput = components['schemas']['PitchInput'];
export type Amenity = components['schemas']['Amenity'];
export type Surface = components['schemas']['Surface'];

/** What is wrong with a form, by field, as the end of a `field.` text. */
type Problems<T> = Partial<Record<keyof T, 'required' | 'too_short' | 'invalid'>>;

/** The form about a venue, as it is on screen. */
export interface VenueDraft {
  name: string;
  cityId: string;
  address: string;
  /** The centre of the city until the owner stands there and says so. */
  position?: { lat: number; lng: number };
  phone: string;
  description: string;
  amenities: Amenity[];
}

export const newVenue = (cityId: string | null | undefined): VenueDraft => ({
  name: '',
  cityId: cityId ?? DEFAULT_CITY_ID,
  address: '',
  phone: '',
  description: '',
  amenities: [],
});

export const fromVenue = (venue: Venue): VenueDraft => ({
  name: venue.name,
  cityId: venue.cityId,
  address: venue.address,
  position: { lat: venue.lat, lng: venue.lng },
  phone: venue.phone ?? '',
  description: venue.description,
  amenities: venue.amenities,
});

const name = (typed: string, atLeast: number) =>
  !typed.trim() ? 'required' : typed.trim().length < atLeast ? 'too_short' : undefined;

/** What the form can tell by itself, before asking the server. */
export const venueProblems = (draft: VenueDraft): Problems<VenueDraft> => ({
  name: name(draft.name, 3),
  address: name(draft.address, 5),
});

export const toVenueInput = (
  { position, ...draft }: VenueDraft,
  centre: { lat: number; lng: number },
): VenueInput => ({
  ...draft,
  ...(position ?? centre),
  name: draft.name.trim(),
  address: draft.address.trim(),
  phone: draft.phone.trim(),
  description: draft.description.trim(),
});

/** The form about a pitch, as it is on screen. */
export interface PitchDraft {
  name: string;
  format: Pitch['format'];
  surface: Surface;
  /** Dirhams an hour, as typed. */
  price: string;
  slotMinutes: number;
  covered: boolean;
  lit: boolean;
  active: boolean;
}

export const newPitch = (): PitchDraft => ({
  name: '',
  format: '5v5',
  surface: 'artificial_turf',
  price: '',
  slotMinutes: 60,
  covered: false,
  lit: true,
  active: true,
});

export const fromPitch = (pitch: Pitch): PitchDraft => ({
  name: pitch.name,
  format: pitch.format,
  surface: pitch.surface,
  price: String(pitch.pricePerHourCents / 100),
  slotMinutes: pitch.slotMinutes,
  covered: pitch.covered,
  lit: pitch.lit,
  active: pitch.active,
});

export const pitchProblems = (draft: PitchDraft): Problems<PitchDraft> => ({
  name: name(draft.name, 1),
  price: !draft.price.trim()
    ? 'required'
    : toCents(draft.price) === undefined
      ? 'invalid'
      : undefined,
});

/** A new pitch is always open, and the API takes no word about it. */
export const toPitchInput = (
  { price, active, ...draft }: PitchDraft,
  isNew: boolean,
): PitchInput => ({
  ...draft,
  slotMinutes: draft.slotMinutes as PitchInput['slotMinutes'],
  name: draft.name.trim(),
  pricePerHourCents: toCents(price),
  ...(isNew ? {} : { active }),
});
