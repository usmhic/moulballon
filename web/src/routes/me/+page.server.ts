import type { PageServerLoad } from './$types';
import { createApi, maybe } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = requireUser(locals, url);
  const api = createApi(locals.token, locals.locale);
  const [games, bookings, groups, profile, connections] = await Promise.all([
    api.GET('/v1/me/games', { params: { query: { limit: 6 } } }),
    api.GET('/v1/me/bookings', { params: { query: { limit: 3 } } }),
    api.GET('/v1/me/groups'),
    api.GET('/v1/players/{id}', { params: { path: { id: user.id } } }),
    api.GET('/v1/connections'),
  ]);
  return {
    games: maybe(games)?.items ?? [],
    bookings: maybe(bookings)?.items ?? [],
    groups: maybe(groups) ?? [],
    profile: maybe(profile),
    pendingConnections: (maybe(connections) ?? []).filter(
      (c) => c.status === 'pending' && !c.outgoing,
    ).length,
  };
};
