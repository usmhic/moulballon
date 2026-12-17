import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, maybe, must } from '#lib/server/api.js';
import { int, str } from '#lib/server/forms.js';
import { localDate } from '#lib/format.js';

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const api = createApi(locals.token, locals.locale);
  const venue = must(await api.GET('/v1/venues/{id}', { params: { path: { id: params.id } } }));
  const active = venue.pitches.filter((p) => p.active);
  const pitchId =
    active.find((p) => p.id === url.searchParams.get('pitch'))?.id ?? active[0]?.id ?? null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('date') ?? '')
    ? url.searchParams.get('date')!
    : localDate();
  const availability = pitchId
    ? maybe(
        await api.GET('/v1/pitches/{id}/availability', {
          params: { path: { id: pitchId }, query: { date } },
        }),
      )
    : null;
  const meta = maybe(await api.GET('/v1/meta'));
  return { venue, pitchId, date, availability, onlinePayments: meta?.onlinePayments ?? false };
};

export const actions: Actions = {
  book: async ({ request, locals, params, url }) => {
    if (!locals.user)
      redirect(303, `/login?next=${encodeURIComponent(`/venues/${params.id}${url.search}`)}`);
    const fd = await request.formData();
    const method = str(fd, 'paymentMethod') === 'online' ? ('online' as const) : ('cash' as const);
    const api = createApi(locals.token, locals.locale);
    const r = await api.POST('/v1/bookings', {
      body: {
        pitchId: str(fd, 'pitchId'),
        startsAt: str(fd, 'startsAt'),
        durationMinutes: int(fd, 'durationMinutes'),
        paymentMethod: method,
        notes: str(fd, 'notes'),
      },
    });
    if (!r.data) return failed(r);
    if (method === 'online') {
      const co = await api.POST('/v1/bookings/{id}/checkout', {
        params: { path: { id: r.data.id } },
      });
      if (co.data) redirect(303, co.data.url);
    }
    redirect(303, `/bookings/${r.data.id}?created=1`);
  },
};
