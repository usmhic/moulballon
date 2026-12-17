import type { Actions, PageServerLoad } from './$types';
import type { components } from '#lib/api/schema.js';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireAdmin } from '#lib/server/guards.js';
import { str } from '#lib/server/forms.js';

type Status = components['schemas']['VenueStatus'];
const statuses: Status[] = ['draft', 'published', 'suspended'];

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  const api = createApi(locals.token, locals.locale);
  const status = statuses.find((s) => s === url.searchParams.get('status'));
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
  const [stats, venues, cities] = await Promise.all([
    api.GET('/v1/admin/stats'),
    api.GET('/v1/admin/venues', { params: { query: { status, limit: 30, offset } } }),
    api.GET('/v1/cities', { params: { query: { all: true } } }),
  ]);
  return {
    stats: must(stats),
    venues: must(venues),
    cities: must(cities),
    status: status ?? '',
    statuses,
  };
};

export const actions: Actions = {
  venue: async ({ locals, request, url }) => {
    requireAdmin(locals, url);
    const fd = await request.formData();
    const status = statuses.find((s) => s === str(fd, 'status'));
    if (!status) return { ok: false };
    const r = await createApi(locals.token, locals.locale).PATCH('/v1/admin/venues/{id}', {
      params: { path: { id: str(fd, 'id') } },
      body: { status },
    });
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
  city: async ({ locals, request, url }) => {
    requireAdmin(locals, url);
    const fd = await request.formData();
    const r = await createApi(locals.token, locals.locale).PATCH('/v1/admin/cities/{id}', {
      params: { path: { id: str(fd, 'id') } },
      body: { active: str(fd, 'active') === '1' },
    });
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
};
