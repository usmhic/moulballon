import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { str } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireUser(locals, url);
  const api = createApi(locals.token, locals.locale);
  const [groups, invitations] = await Promise.all([
    api.GET('/v1/me/groups'),
    api.GET('/v1/me/invitations'),
  ]);
  return {
    groups: must(groups),
    invitations: must(invitations).filter((i) => i.status === 'pending'),
  };
};

export const actions: Actions = {
  respond: async ({ locals, request }) => {
    const fd = await request.formData();
    const id = str(fd, 'id');
    const api = createApi(locals.token, locals.locale);
    const r =
      str(fd, 'answer') === 'accept'
        ? await api.POST('/v1/invitations/{id}/accept', { params: { path: { id } } })
        : await api.POST('/v1/invitations/{id}/decline', { params: { path: { id } } });
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
};
