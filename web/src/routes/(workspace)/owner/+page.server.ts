import type { PageServerLoad } from './$types';
import { createApi, maybe, must } from '#lib/server/api.js';
import { requireOwner } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireOwner(locals, url);
  const api = createApi(locals.token, locals.locale);
  const [summary, venues, bookings] = await Promise.all([
    api.GET('/v1/owner/summary'),
    api.GET('/v1/owner/venues'),
    api.GET('/v1/owner/bookings', {
      params: { query: { from: new Date().toISOString(), limit: 20 } },
    }),
  ]);
  const mine = must(venues);
  // Until a first venue is online, the page shows the way there.
  const online = mine.some((v) => v.status !== 'draft');
  const draft = online ? undefined : mine[0];
  return {
    summary: must(summary),
    bookings: must(bookings)
      .items.filter((b) => b.status === 'confirmed' || b.status === 'pending_payment')
      .slice(0, 6),
    online,
    draft: draft
      ? maybe(await api.GET('/v1/venues/{id}', { params: { path: { id: draft.id } } }))
      : null,
  };
};
