import type { PageServerLoad } from './$types';
import { createApi, maybe } from '#lib/server/api.js';

// Signed-in players see their own city first; visitors see the whole country.
export const load: PageServerLoad = async ({ locals }) => {
  const api = createApi(locals.token, locals.locale);
  const cityId = locals.user?.cityId ?? undefined;
  const [games, venues, cities] = await Promise.all([
    api.GET('/v1/games', { params: { query: { cityId, limit: 6, hideFull: true } } }),
    api.GET('/v1/venues', { params: { query: { cityId, limit: 6 } } }),
    api.GET('/v1/cities'),
  ]);
  const cityList = maybe(cities) ?? [];
  return {
    games: maybe(games)?.items ?? [],
    venues: maybe(venues)?.items ?? [],
    city: cityList.find((c) => c.id === cityId) ?? null,
    cityCount: cityList.length,
  };
};
