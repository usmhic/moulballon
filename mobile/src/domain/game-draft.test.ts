import { describe, expect, it } from 'vitest';
import {
  type GameDraft,
  defaultKickOff,
  playersFor,
  toCents,
  toChanges,
  toInput,
} from './game-draft';

const centre = { lat: 33.57, lng: -7.59 };
const draft: GameDraft = {
  source: 'free',
  title: ' Five du jeudi ',
  description: '',
  bookingId: 'b1',
  venueId: 'v1',
  cityId: 'casablanca',
  locationName: ' Plage ',
  startsAt: '2026-07-01T20:00',
  minutes: 60,
  format: '7v7',
  skillLevel: 'any',
  price: '',
  visibility: 'public',
  groupId: 'g1',
};

describe('toCents', () => {
  it.each([
    ['', 0],
    ['30', 3000],
    ['30,5', 3050],
    [' 150.50 ', 15050],
    ['٣٠٫٥', 3050],
  ])('reads %j as %i cents', (typed, cents) => expect(toCents(typed)).toBe(cents));

  it.each(['abc', '-5', '1.234', '1,2,3'])('refuses %j', (typed) =>
    expect(toCents(typed)).toBeUndefined(),
  );
});

describe('toInput', () => {
  it('sends the place and the time of a game somewhere else', () => {
    const input = toInput(draft, centre);
    expect(input).toMatchObject({
      title: 'Five du jeudi',
      locationName: 'Plage',
      cityId: 'casablanca',
      startsAt: '2026-07-01T19:00:00.000Z',
      maxPlayers: 14,
      ...centre,
    });
    expect(input).not.toHaveProperty('venueId');
    expect(input.groupId).toBeUndefined();
  });

  it('prefers where the organiser stands over the centre of the city', () => {
    const position = { lat: 33.6, lng: -7.6 };
    expect(toInput({ ...draft, position }, centre)).toMatchObject(position);
  });

  it('leaves the place, the time and the format to a booking', () => {
    const input = toInput({ ...draft, source: 'booking' }, centre);
    expect(input.bookingId).toBe('b1');
    for (const key of ['startsAt', 'format', 'venueId', 'cityId', 'lat'])
      expect(input).not.toHaveProperty(key);
  });

  it('names the group only when the game is for the group', () => {
    expect(toInput({ ...draft, visibility: 'group' }, centre).groupId).toBe('g1');
  });
});

it('does not send a new time for a game on a booking', () => {
  expect(toChanges(draft)).toHaveProperty('startsAt');
  expect(toChanges({ ...draft, source: 'booking' })).not.toHaveProperty('startsAt');
});

it('counts the players of each format', () => {
  expect([playersFor('5v5'), playersFor('11v11')]).toEqual([10, 22]);
});

it('proposes tomorrow evening in Morocco', () => {
  expect(defaultKickOff(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-03T20:00');
});
