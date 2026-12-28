import type { Booking } from '#lib/api/types.js';
import { api, ask, isOffline } from '@/api';

interface Wanted {
  pitchId: string;
  startsAt: string;
}

/** Books a pitch. When the answer got lost on its way, looks whether it was booked before failing. */
export async function bookPitch(
  request: Wanted & { durationMinutes: number; paymentMethod: 'cash' | 'online'; notes: string },
): Promise<Booking> {
  try {
    return await ask(api.POST('/v1/bookings', { body: request }));
  } catch (e) {
    const made = isOffline(e) ? await findBooking(request) : undefined;
    if (!made) throw e;
    return made;
  }
}

async function findBooking(wanted: Wanted) {
  try {
    const mine = await ask(api.GET('/v1/me/bookings', { params: { query: { limit: 50 } } }));
    return mine.items.find(
      (b) =>
        b.pitchId === wanted.pitchId &&
        Date.parse(b.startsAt) === Date.parse(wanted.startsAt) &&
        (b.status === 'confirmed' || b.status === 'pending_payment'),
    );
  } catch {
    return undefined;
  }
}
