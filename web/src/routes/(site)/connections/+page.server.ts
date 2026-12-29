import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { str } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireUser(locals, url);
  const all = must(await createApi(locals.token, locals.locale).GET('/v1/connections'));
  return {
    incoming: all.filter((c) => c.status === 'pending' && !c.outgoing),
    outgoing: all.filter((c) => c.status === 'pending' && c.outgoing),
    accepted: all.filter((c) => c.status === 'accepted'),
  };
};

export const actions: Actions = {
  accept: async ({ locals, request }) => {
    const id = str(await request.formData(), 'id');
    const r = await createApi(locals.token, locals.locale).POST('/v1/connections/{id}/accept', {
      params: { path: { id } },
    });
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
  remove: async ({ locals, request }) => {
    const id = str(await request.formData(), 'id');
    const r = await createApi(locals.token, locals.locale).DELETE('/v1/connections/{id}', {
      params: { path: { id } },
    });
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
};
