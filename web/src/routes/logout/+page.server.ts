import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi } from '#lib/server/api.js';
import { clearSession, refreshToken } from '#lib/server/session.js';

export const load: PageServerLoad = () => redirect(303, '/');

export const actions: Actions = {
  default: async ({ cookies, locals }) => {
    const rt = refreshToken(cookies);
    if (rt)
      await createApi(null, locals.locale).POST('/v1/auth/logout', { body: { refreshToken: rt } });
    clearSession(cookies);
    redirect(303, '/');
  },
};
