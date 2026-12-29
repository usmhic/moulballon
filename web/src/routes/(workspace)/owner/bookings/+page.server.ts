import type { Actions, PageServerLoad } from './$types';
import { bookingStatuses } from '#lib/bookings.js';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireOwner } from '#lib/server/guards.js';
import { choice, listQuery } from '#lib/server/lists.js';
import { str } from '#lib/server/forms.js';
import { addDays, casablancaToUtc } from '#lib/format.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireOwner(locals, url);
  const q = url.searchParams;
  const api = createApi(locals.token, locals.locale);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get('date') ?? '') ? q.get('date')! : null;
  const { limit, offset } = listQuery(url);
  const [venues, page] = await Promise.all([
    api.GET('/v1/owner/venues'),
    api.GET('/v1/owner/bookings', {
      params: {
        query: {
          venueId: q.get('venue') || undefined,
          status: choice(url, 'status', bookingStatuses),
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
          limit,
          offset,
        },
      },
    }),
  ]);
  return {
    venues: must(venues),
    page: must(page),
    query: { limit, offset },
    statuses: bookingStatuses,
    date,
  };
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
