import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireOwner } from '#lib/server/guards.js';
import { venueInput } from '#lib/server/venueForm.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireOwner(locals, url);
  const api = createApi(locals.token, locals.locale);
  const [meta, cities] = await Promise.all([api.GET('/v1/meta'), api.GET('/v1/cities')]);
  return { amenities: must(meta).amenities, cities: must(cities) };
};

export const actions: Actions = {
  default: async ({ locals, request, url }) => {
    requireOwner(locals, url);
    const body = venueInput(await request.formData());
    const r = await createApi(locals.token, locals.locale).POST('/v1/venues', { body });
    if (!r.data) return failed(r, body);
    redirect(303, `/owner/venues/${r.data.id}?tab=pitches&created=1`);
  },
};
