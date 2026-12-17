import { describe, expect, it } from 'vitest';
import type { Notification } from '#lib/api/types.js';
import { notificationHref, notificationParams } from './notifications.js';

const n = (kind: string, data: Record<string, unknown>) =>
  ({
    id: 'n1',
    kind,
    data,
    readAt: null,
    createdAt: '2026-07-01T10:00:00Z',
  }) as unknown as Notification;

describe('notificationHref', () => {
  it('opens the thing the notification is about', () => {
    expect(notificationHref(n('booking.confirmed', { bookingId: 'b1' }))).toBe('/bookings/b1');
    expect(notificationHref(n('game.reminder', { gameId: 'g1' }))).toBe('/games/g1');
    expect(notificationHref(n('group.joined', { groupId: 'gr1' }))).toBe('/groups/gr1?tab=members');
    expect(notificationHref(n('connection.accepted', { userId: 'u2' }))).toBe('/players/u2');
    expect(notificationHref(n('endorsement.received', {}), 'me')).toBe('/players/me');
  });

  it('falls back to the home page for unknown kinds', () => {
    expect(notificationHref(n('something.new', {}))).toBe('/');
  });
});

describe('notificationParams', () => {
  it('keeps only string values', () => {
    expect(
      notificationParams(n('game.joined', { title: 'Five', count: 3, userName: 'Salma' })),
    ).toEqual({
      title: 'Five',
      userName: 'Salma',
    });
  });
});
