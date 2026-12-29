import type { Booking } from './api/types.js';

/** Every state of a booking, in the order of its life. */
export const bookingStatuses = [
  'pending_payment',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
  'expired',
] as const satisfies Booking['status'][];

/** Whether the venue (or an admin) can still cancel: any time before the end. Players have less. */
export const cancellableByVenue = (b: Pick<Booking, 'status' | 'endsAt'>, now = new Date()) =>
  (b.status === 'confirmed' || b.status === 'pending_payment') && new Date(b.endsAt) > now;
