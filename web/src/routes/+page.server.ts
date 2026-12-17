import type { PageServerLoad } from './$types';
import { createApi, maybe } from '#lib/server/api.js';

export const load: PageServerLoad = async ({ locals }) => {
  const api = createApi(locals.token, locals.locale);
  const [games, venues] = await Promise.all([
    api.GET('/v1/games', { params: { query: { cityId: 'tangier', limit: 6, hideFull: true } } }),
    api.GET('/v1/venues', { params: { query: { cityId: 'tangier', limit: 6 } } }),
  ]);
  return { games: maybe(games)?.items ?? [], venues: maybe(venues)?.items ?? [] };
};
