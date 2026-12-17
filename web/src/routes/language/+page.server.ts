import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { isLocale } from '#lib/i18n/index.js';
import { createApi } from '#lib/server/api.js';
import { safeNext } from '#lib/server/forms.js';
import { setLocaleCookie } from '#lib/server/session.js';

export const load: PageServerLoad = () => redirect(303, '/');

export const actions: Actions = {
  default: async ({ request, cookies, locals }) => {
    const fd = await request.formData();
    const locale = fd.get('locale');
    if (isLocale(locale)) {
      setLocaleCookie(cookies, locale);
      if (locals.user) await createApi(locals.token, locale).PATCH('/v1/me', { body: { locale } });
    }
    redirect(303, safeNext(fd.get('next') as string | null));
  },
};
