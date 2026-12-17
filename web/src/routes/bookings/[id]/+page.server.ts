import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, maybe, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { str } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, params, url }) => {
  requireUser(locals, url);
  const api = createApi(locals.token, locals.locale);
  const booking = must(await api.GET('/v1/bookings/{id}', { params: { path: { id: params.id } } }));
  const meta = maybe(await api.GET('/v1/meta'));
  return {
    booking,
    onlinePayments: meta?.onlinePayments ?? false,
    payment: url.searchParams.get('payment'),
    created: url.searchParams.has('created'),
  };
};

export const actions: Actions = {
  cancel: async ({ locals, params, request }) => {
    const fd = await request.formData();
    const r = await createApi(locals.token, locals.locale).POST('/v1/bookings/{id}/cancel', {
      params: { path: { id: params.id } },
      body: { reason: str(fd, 'reason') || undefined },
    });
    if (!r.data) return failed(r);
    return { ok: true, cancelled: true };
  },
  pay: async ({ locals, params }) => {
    const r = await createApi(locals.token, locals.locale).POST('/v1/bookings/{id}/checkout', {
      params: { path: { id: params.id } },
    });
    if (!r.data) return failed(r);
    redirect(303, r.data.url);
  },
};
