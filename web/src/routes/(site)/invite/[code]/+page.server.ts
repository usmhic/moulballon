import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals, params, url }) => {
  requireUser(locals, url);
  const group = must(
    await createApi(locals.token, locals.locale).GET('/v1/invites/{code}', {
      params: { path: { code: params.code } },
    }),
  );
  if (group.myRole) redirect(303, `/groups/${group.id}`);
  return { group };
};

export const actions: Actions = {
  default: async ({ locals, params, url }) => {
    requireUser(locals, url);
    const r = await createApi(locals.token, locals.locale).POST('/v1/invites/{code}/join', {
      params: { path: { code: params.code } },
    });
    if (!r.data) return failed(r);
    redirect(303, `/groups/${r.data.id}`);
  },
};
