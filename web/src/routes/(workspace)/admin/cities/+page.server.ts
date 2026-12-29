import type { Actions, PageServerLoad } from './$types';
import { adminChange } from '#lib/server/admin.js';
import { createApi, must } from '#lib/server/api.js';
import { str } from '#lib/server/forms.js';
import { requireAdmin } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  const api = createApi(locals.token, locals.locale);
  return { cities: must(await api.GET('/v1/admin/cities')) };
};

export const actions: Actions = {
  default: (event) =>
    adminChange(event, (api, fd) =>
      api.PATCH('/v1/admin/cities/{id}', {
        params: { path: { id: str(fd, 'id') } },
        body: { active: str(fd, 'active') === '1' },
      }),
    ),
};
