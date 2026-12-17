import type { PageServerLoad } from './$types';
import { createApi, must } from '#lib/server/api.js';
import { requireOwner } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireOwner(locals, url);
  const api = createApi(locals.token, locals.locale);
  const [summary, venues, bookings] = await Promise.all([
    api.GET('/v1/owner/summary'),
    api.GET('/v1/owner/venues'),
    api.GET('/v1/owner/bookings', {
      params: { query: { from: new Date().toISOString(), limit: 8 } },
    }),
  ]);
  return { summary: must(summary), venues: must(venues), bookings: must(bookings).items };
};
