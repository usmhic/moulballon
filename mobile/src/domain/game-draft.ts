import type { components } from '#lib/api/schema.js';
import type { Format, GameDetail } from '#lib/api/types.js';
import { addDays, casablancaToUtc, localDate, localInput } from '#lib/format.js';

export type GameInput = components['schemas']['GameInput'];
export type GameSkillLevel = components['schemas']['GameSkillLevel'];
export type Visibility = components['schemas']['Visibility'];
export type Source = 'booking' | 'venue' | 'free';

/** The form to organise a game, as it is on screen. */
export interface GameDraft {
  source: Source;
  title: string;
  description: string;
  bookingId?: string;
  venueId?: string;
  cityId: string;
  locationName: string;
  position?: { lat: number; lng: number };
  /** Moroccan time, "YYYY-MM-DDTHH:MM". */
  startsAt: string;
  minutes: number;
  format: Format;
  skillLevel: GameSkillLevel;
  /** The default for the format until the organiser changes it. */
  maxPlayers?: number;
  /** Dirhams, as typed. */
  price: string;
  visibility: Visibility;
  groupId?: string;
}

/** Players on the pitch for a format: "5v5" is ten. */
export const playersFor = (format: Format): number => Number.parseInt(format, 10) * 2;

/** "150" or "150,50" dirhams, also in Arabic digits, as cents; undefined when it is not an amount. */
export function toCents(typed: string): number | undefined {
  const text = typed
    .trim()
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[,٫]/, '.');
  if (text === '') return 0;
  return /^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : undefined;
}

/** Tomorrow at 20:00, when most games are. */
export const defaultKickOff = (now = new Date()): string => `${addDays(localDate(now), 1)}T20:00`;

/** What the API needs to publish the game. */
export function toInput(draft: GameDraft, centre: { lat: number; lng: number }): GameInput {
  const input: GameInput = {
    title: draft.title.trim(),
    description: draft.description.trim(),
    skillLevel: draft.skillLevel,
    maxPlayers: draft.maxPlayers ?? playersFor(draft.format),
    pricePerPlayerCents: toCents(draft.price),
    visibility: draft.visibility,
    groupId: draft.visibility === 'group' ? draft.groupId : undefined,
    durationMinutes: draft.minutes,
  };
  // A booking already says where, when and which format.
  if (draft.source === 'booking') return { ...input, bookingId: draft.bookingId };
  const when = { startsAt: casablancaToUtc(draft.startsAt), format: draft.format };
  if (draft.source === 'venue') return { ...input, ...when, venueId: draft.venueId };
  return {
    ...input,
    ...when,
    cityId: draft.cityId,
    locationName: draft.locationName.trim(),
    ...(draft.position ?? centre),
  };
}

/** The form filled in with a game that exists, to change it. */
export function fromGame(game: GameDetail): GameDraft {
  return {
    source: game.bookingId ? 'booking' : game.venueId ? 'venue' : 'free',
    title: game.title,
    description: game.description,
    bookingId: game.bookingId ?? undefined,
    venueId: game.venueId ?? undefined,
    cityId: game.cityId,
    locationName: game.locationName,
    position: { lat: game.lat, lng: game.lng },
    startsAt: localInput(game.startsAt),
    minutes: game.durationMinutes,
    format: game.format,
    skillLevel: game.skillLevel,
    maxPlayers: game.maxPlayers,
    price: game.pricePerPlayerCents ? String(game.pricePerPlayerCents / 100) : '',
    visibility: game.visibility,
    groupId: game.groupId ?? undefined,
  };
}

/** What the API lets change afterwards: the place stays, and a booking fixes the time. */
export function toChanges(draft: GameDraft): GameInput {
  const changes: Partial<GameInput> = {
    title: draft.title.trim(),
    description: draft.description.trim(),
    skillLevel: draft.skillLevel,
    maxPlayers: draft.maxPlayers ?? playersFor(draft.format),
    pricePerPlayerCents: toCents(draft.price) ?? 0,
    ...(draft.source !== 'booking' && {
      startsAt: casablancaToUtc(draft.startsAt),
      durationMinutes: draft.minutes,
    }),
  };
  // The generated type wants a duration, which a booking does not let change.
  return changes as GameInput;
}
