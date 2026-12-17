import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, maybe, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { cents, int, localDateTime, num, optStr, str } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireUser(locals, url);
  const api = createApi(locals.token, locals.locale);
  const venueId = url.searchParams.get('venue');
  const [bookings, groups, cities, venue] = await Promise.all([
    api.GET('/v1/me/bookings', { params: { query: { limit: 50 } } }),
    api.GET('/v1/me/groups'),
    api.GET('/v1/cities'),
    venueId ? api.GET('/v1/venues/{id}', { params: { path: { id: venueId } } }) : null,
  ]);
  return {
    bookings: (maybe(bookings)?.items ?? []).filter(
      (b) => b.status === 'confirmed' || b.status === 'pending_payment',
    ),
    groups: maybe(groups) ?? [],
    cities: must(cities),
    venue: venue ? maybe(venue) : null,
    bookingId: url.searchParams.get('booking'),
    groupId: url.searchParams.get('group'),
  };
};

export const actions: Actions = {
  default: async ({ request, locals, url }) => {
    requireUser(locals, url);
    const fd = await request.formData();
    const source = str(fd, 'source');
    const visibility =
      (['public', 'group', 'private'] as const).find((v) => v === str(fd, 'visibility')) ??
      'public';
    const body: Record<string, unknown> = {
      title: str(fd, 'title'),
      description: str(fd, 'description'),
      skillLevel: optStr(fd, 'skillLevel'),
      maxPlayers: int(fd, 'maxPlayers'),
      pricePerPlayerCents: cents(fd, 'price') ?? 0,
      visibility,
      groupId: visibility === 'group' || optStr(fd, 'groupId') ? optStr(fd, 'groupId') : undefined,
    };
    if (source === 'booking') {
      body.bookingId = optStr(fd, 'bookingId');
    } else {
      body.startsAt = localDateTime(fd, 'startsAt');
      body.durationMinutes = int(fd, 'durationMinutes');
      body.format = optStr(fd, 'format');
      if (source === 'venue') {
        body.venueId = optStr(fd, 'venueId');
      } else {
        body.cityId = optStr(fd, 'cityId');
        body.locationName = str(fd, 'locationName');
        body.lat = num(fd, 'lat');
        body.lng = num(fd, 'lng');
      }
    }
    const r = await createApi(locals.token, locals.locale).POST('/v1/games', {
      body: body as never,
    });
    if (!r.data) return failed(r, Object.fromEntries(fd.entries()) as Record<string, unknown>);
    redirect(303, `/games/${r.data.id}`);
  },
};
