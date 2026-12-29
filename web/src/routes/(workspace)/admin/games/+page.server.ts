import type { Actions, PageServerLoad } from './$types';
import type { Game } from '#lib/api/types.js';
import { adminChange } from '#lib/server/admin.js';
import { createApi, must } from '#lib/server/api.js';
import { str } from '#lib/server/forms.js';
import { requireAdmin } from '#lib/server/guards.js';
import { choice, listQuery } from '#lib/server/lists.js';

const statuses: Game['status'][] = ['open', 'completed', 'cancelled'];

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  const query = { ...listQuery(url), status: choice(url, 'status', statuses) };
  const r = await createApi(locals.token, locals.locale).GET('/v1/admin/games', {
    params: { query },
  });
  return { list: must(r), query, statuses };
};

export const actions: Actions = {
  cancel: (event) =>
    adminChange(event, (api, fd) =>
      api.POST('/v1/games/{id}/cancel', { params: { path: { id: str(fd, 'id') } } }),
    ),
};
