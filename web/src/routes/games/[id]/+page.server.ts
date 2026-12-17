import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, maybe, must } from '#lib/server/api.js';
import { all } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, params }) => {
  const api = createApi(locals.token, locals.locale);
  const game = must(await api.GET('/v1/games/{id}', { params: { path: { id: params.id } } }));
  const connections = locals.user ? (maybe(await api.GET('/v1/connections')) ?? []) : [];
  return { game, connections: connections.filter((c) => c.status === 'accepted') };
};

const login = (id: string) => redirect(303, `/login?next=/games/${id}`);

export const actions: Actions = {
  join: async ({ locals, params }) => {
    if (!locals.user) login(params.id);
    const r = await createApi(locals.token, locals.locale).POST('/v1/games/{id}/join', {
      params: { path: { id: params.id } },
    });
    if (!r.data) return failed(r);
    return { ok: true, joined: r.data.myStatus };
  },
  leave: async ({ locals, params }) => {
    if (!locals.user) login(params.id);
    const r = await createApi(locals.token, locals.locale).POST('/v1/games/{id}/leave', {
      params: { path: { id: params.id } },
    });
    if (r.response.status !== 204) return failed(r);
    return { ok: true };
  },
  cancel: async ({ locals, params }) => {
    if (!locals.user) login(params.id);
    const r = await createApi(locals.token, locals.locale).POST('/v1/games/{id}/cancel', {
      params: { path: { id: params.id } },
    });
    if (r.response.status !== 204) return failed(r);
    return { ok: true };
  },
  invite: async ({ locals, params, request }) => {
    if (!locals.user) login(params.id);
    const userIds = all(await request.formData(), 'userId');
    if (userIds.length === 0) return { ok: true, invited: 0 };
    const r = await createApi(locals.token, locals.locale).POST('/v1/games/{id}/invitations', {
      params: { path: { id: params.id } },
      body: { userIds },
    });
    if (!r.data) return failed(r);
    return { ok: true, invited: r.data.invited.length };
  },
};
