import type { PageServerLoad } from './$types';
import { createApi, must } from '#lib/server/api.js';
import { requireOwner } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireOwner(locals, url);
  const api = createApi(locals.token, locals.locale);
  return { venues: must(await api.GET('/v1/owner/venues')) };
};
