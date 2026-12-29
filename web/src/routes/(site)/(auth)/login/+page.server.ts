import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { homeOf } from '#lib/roles.js';
import { createApi, failed } from '#lib/server/api.js';
import { safeNext, str } from '#lib/server/forms.js';
import { saveSession } from '#lib/server/session.js';

export const load: PageServerLoad = ({ locals, url }) => {
  if (locals.user) redirect(303, safeNext(url.searchParams.get('next'), homeOf(locals.user.role)));
};

export const actions: Actions = {
  default: async ({ request, cookies, locals, url }) => {
    const fd = await request.formData();
    const email = str(fd, 'email');
    const r = await createApi(null, locals.locale).POST('/v1/auth/login', {
      body: { email, password: String(fd.get('password') ?? '') },
    });
    if (!r.data) return failed(r, { email });
    saveSession(cookies, r.data);
    redirect(303, safeNext(url.searchParams.get('next'), homeOf(r.data.user.role)));
  },
};
