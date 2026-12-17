import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals }) => {
  if (locals.user && locals.user.role !== 'player') redirect(303, '/owner');
};

export const actions: Actions = {
  default: async ({ locals, url }) => {
    requireUser(locals, url);
    const r = await createApi(locals.token, locals.locale).PATCH('/v1/me', {
      body: { role: 'owner' },
    });
    if (!r.data) return failed(r);
    redirect(303, '/owner/venues/new');
  },
};
