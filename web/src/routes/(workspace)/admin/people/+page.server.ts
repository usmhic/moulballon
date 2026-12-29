import type { Actions, PageServerLoad } from './$types';
import type { User } from '#lib/api/types.js';
import { adminChange } from '#lib/server/admin.js';
import { createApi, must } from '#lib/server/api.js';
import { str } from '#lib/server/forms.js';
import { requireAdmin } from '#lib/server/guards.js';
import { choice, listQuery } from '#lib/server/lists.js';

const roles: User['role'][] = ['player', 'owner', 'admin'];

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  const query = {
    ...listQuery(url),
    role: choice(url, 'role', roles),
    suspended: choice(url, 'suspended', ['1']) ? true : undefined,
  };
  const r = await createApi(locals.token, locals.locale).GET('/v1/admin/users', {
    params: { query },
  });
  return { list: must(r), query, roles };
};

export const actions: Actions = {
  role: (event) =>
    adminChange(event, (api, fd) =>
      api.PATCH('/v1/admin/users/{id}', {
        params: { path: { id: str(fd, 'id') } },
        body: { role: roles.find((r) => r === str(fd, 'role')) },
      }),
    ),
  suspend: (event) =>
    adminChange(event, (api, fd) =>
      api.PATCH('/v1/admin/users/{id}', {
        params: { path: { id: str(fd, 'id') } },
        body: { suspended: true, reason: str(fd, 'reason') },
      }),
    ),
  restore: (event) =>
    adminChange(event, (api, fd) =>
      api.PATCH('/v1/admin/users/{id}', {
        params: { path: { id: str(fd, 'id') } },
        body: { suspended: false },
      }),
    ),
};
