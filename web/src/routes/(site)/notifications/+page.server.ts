import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { safeNext, str } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireUser(locals, url);
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
  const page = must(
    await createApi(locals.token, locals.locale).GET('/v1/notifications', {
      params: { query: { limit: 30, offset } },
    }),
  );
  return { page };
};

export const actions: Actions = {
  open: async ({ locals, request, url }) => {
    requireUser(locals, url);
    const fd = await request.formData();
    const id = str(fd, 'id');
    if (id)
      await createApi(locals.token, locals.locale).POST('/v1/notifications/read', {
        body: { ids: [id] },
      });
    redirect(303, safeNext(str(fd, 'href'), '/notifications'));
  },
  readAll: async ({ locals, url }) => {
    requireUser(locals, url);
    const r = await createApi(locals.token, locals.locale).POST('/v1/notifications/read', {
      body: {},
    });
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
};
