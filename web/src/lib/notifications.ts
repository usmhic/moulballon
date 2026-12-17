import type { Notification } from '#lib/api/types.js';

type Data = Record<string, unknown>;
const s = (d: Data, k: string) => (typeof d[k] === 'string' ? (d[k] as string) : '');

/** Where a notification leads when opened. */
export function notificationHref(n: Notification, meId?: string): string {
  const d = n.data as Data;
  switch (n.kind) {
    case 'booking.created':
    case 'booking.confirmed':
    case 'booking.cancelled':
      return `/bookings/${s(d, 'bookingId')}`;
    case 'group.invited':
      return '/groups';
    case 'group.joined':
      return `/groups/${s(d, 'groupId')}?tab=members`;
    case 'connection.requested':
      return '/connections';
    case 'connection.accepted':
      return `/players/${s(d, 'userId')}`;
    case 'endorsement.received':
      return meId ? `/players/${meId}` : '/me';
    default:
      return s(d, 'gameId') ? `/games/${s(d, 'gameId')}` : '/';
  }
}

/** The string parameters a notification message can use. */
export function notificationParams(n: Notification): Record<string, string> {
  const d = n.data as Data;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) if (typeof v === 'string') out[k] = v;
  return out;
}
