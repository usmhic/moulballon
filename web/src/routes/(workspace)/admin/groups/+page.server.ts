import type { Actions, PageServerLoad } from './$types';
import { adminChange } from '#lib/server/admin.js';
import { createApi, must } from '#lib/server/api.js';
import { str } from '#lib/server/forms.js';
import { requireAdmin } from '#lib/server/guards.js';
import { listQuery } from '#lib/server/lists.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  const query = listQuery(url);
  const r = await createApi(locals.token, locals.locale).GET('/v1/admin/groups', {
    params: { query },
  });
  return { list: must(r), query };
};

export const actions: Actions = {
  delete: (event) =>
    adminChange(event, (api, fd) =>
      api.DELETE('/v1/admin/groups/{id}', { params: { path: { id: str(fd, 'id') } } }),
    ),
};
