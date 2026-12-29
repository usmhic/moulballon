import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { homeOf } from '#lib/roles.js';
import { createApi, failed, must } from '#lib/server/api.js';
import { optStr, safeNext, str } from '#lib/server/forms.js';
import { saveSession } from '#lib/server/session.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.user) redirect(303, homeOf(locals.user.role));
  const cities = must(await createApi(null, locals.locale).GET('/v1/cities'));
  return { cities, role: url.searchParams.get('role') === 'owner' ? 'owner' : 'player' };
};

export const actions: Actions = {
  default: async ({ request, cookies, locals, url }) => {
    const fd = await request.formData();
    const values = {
      email: str(fd, 'email'),
      displayName: str(fd, 'displayName'),
      role: str(fd, 'role') === 'owner' ? ('owner' as const) : ('player' as const),
      cityId: optStr(fd, 'cityId'),
      locale: locals.locale,
    };
    const r = await createApi(null, locals.locale).POST('/v1/auth/register', {
      body: { ...values, password: String(fd.get('password') ?? '') },
    });
    if (!r.data) return failed(r, values);
    saveSession(cookies, r.data);
    const fallback = values.role === 'owner' ? '/owner/venues/new' : '/settings?welcome=1';
    redirect(303, safeNext(url.searchParams.get('next'), fallback));
  },
};
