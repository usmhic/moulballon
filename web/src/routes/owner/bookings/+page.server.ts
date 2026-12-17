import type { Actions, PageServerLoad } from './$types';
import type { Booking } from '#lib/api/types.js';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireOwner } from '#lib/server/guards.js';
import { casablancaToUtc, str } from '#lib/server/forms.js';
import { addDays, localDate } from '#lib/format.js';

const statuses: Booking['status'][] = [
  'pending_payment',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
  'expired',
];

export const load: PageServerLoad = async ({ locals, url }) => {
  requireOwner(locals, url);
  const q = url.searchParams;
  const api = createApi(locals.token, locals.locale);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get('date') ?? '') ? q.get('date')! : null;
  const offset = Math.max(0, Number(q.get('offset')) || 0);
  const [venues, page] = await Promise.all([
    api.GET('/v1/owner/venues'),
    api.GET('/v1/owner/bookings', {
      params: {
        query: {
          venueId: q.get('venue') || undefined,
          status: statuses.find((s) => s === q.get('status')),
          from: date
            ? casablancaToUtc(`${date}T00:00`)
            : q.get('past')
              ? undefined
              : new Date().toISOString(),
          to: date
            ? casablancaToUtc(`${addDays(date, 1)}T00:00`)
            : q.get('past')
              ? new Date().toISOString()
              : undefined,
          limit: 30,
          offset,
        },
      },
    }),
  ]);
  return { venues: must(venues), page: must(page), statuses, date, today: localDate() };
};

export const actions: Actions = {
  mark: async ({ locals, request, url }) => {
    requireOwner(locals, url);
    const fd = await request.formData();
    const status = str(fd, 'status') === 'no_show' ? ('no_show' as const) : ('completed' as const);
    const r = await createApi(locals.token, locals.locale).POST('/v1/owner/bookings/{id}/status', {
      params: { path: { id: str(fd, 'id') } },
      body: { status },
    });
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
};
