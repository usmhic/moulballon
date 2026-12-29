import type { PageServerLoad } from './$types';
import { createApi, must } from '#lib/server/api.js';
import { requireAdmin } from '#lib/server/guards.js';
import { listQuery } from '#lib/server/lists.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  const { limit, offset } = listQuery(url);
  const query = { limit, offset };
  const r = await createApi(locals.token, locals.locale).GET('/v1/admin/activity', {
    params: { query },
  });
  return { list: must(r), query };
};
