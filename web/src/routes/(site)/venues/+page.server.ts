import type { PageServerLoad } from './$types';
import { createApi, maybe, must } from '#lib/server/api.js';
import { chosenCity } from '#lib/cities.js';

const formats = ['5v5', '6v6', '7v7', '8v8', '11v11'] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams;
  const lat = Number(q.get('lat'));
  const lng = Number(q.get('lng'));
  const hasPos = q.has('lat') && q.has('lng') && Number.isFinite(lat) && Number.isFinite(lng);
  const offset = Math.max(0, Number(q.get('offset')) || 0);
  const cityId = chosenCity(q.get('city'), locals.user?.cityId);
  const api = createApi(locals.token, locals.locale);
  const cities = maybe(await api.GET('/v1/cities')) ?? [];
  const page = must(
    await api.GET('/v1/venues', {
      params: {
        query: {
          cityId: hasPos ? undefined : cityId,
          lat: hasPos ? lat : undefined,
          lng: hasPos ? lng : undefined,
          radiusKm: hasPos ? 25 : undefined,
          format: formats.find((f) => f === q.get('format')),
          q: q.get('q') || undefined,
          limit: 24,
          offset,
        },
      },
    }),
  );
  return { page, cities, cityId: cityId ?? 'all', view: q.get('view') === 'map' ? 'map' : 'list' };
};
