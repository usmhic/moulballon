import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { optStr, str } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireUser(locals, url);
  return { cities: must(await createApi(locals.token, locals.locale).GET('/v1/cities')) };
};

export const actions: Actions = {
  default: async ({ locals, request, url }) => {
    requireUser(locals, url);
    const fd = await request.formData();
    const body = {
      name: str(fd, 'name'),
      description: str(fd, 'description'),
      cityId: optStr(fd, 'cityId') ?? null,
    };
    const r = await createApi(locals.token, locals.locale).POST('/v1/groups', { body });
    if (!r.data) return failed(r, body);
    redirect(303, `/groups/${r.data.id}`);
  },
};
