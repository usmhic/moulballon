import { redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { createApi, failed } from '#lib/server/api.js';

export const actions: Actions = {
  default: async ({ request, locals, url }) => {
    const fd = await request.formData();
    const r = await createApi(null, locals.locale).POST('/v1/auth/password/reset', {
      body: {
        token: url.searchParams.get('token') ?? '',
        password: String(fd.get('password') ?? ''),
      },
    });
    if (r.response.status !== 204) return failed(r);
    redirect(303, '/login?reset=1');
  },
};
