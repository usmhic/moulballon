import type { PageServerLoad } from './$types';
import { createApi, must } from '#lib/server/api.js';

const formats = ['5v5', '6v6', '7v7', '8v8', '11v11'] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams;
  const lat = Number(q.get('lat'));
  const lng = Number(q.get('lng'));
  const hasPos = q.has('lat') && q.has('lng') && Number.isFinite(lat) && Number.isFinite(lng);
  const offset = Math.max(0, Number(q.get('offset')) || 0);
  const page = must(
    await createApi(locals.token, locals.locale).GET('/v1/venues', {
      params: {
        query: {
          cityId: hasPos ? undefined : 'tangier',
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
  return { page, view: q.get('view') === 'map' ? 'map' : 'list' };
};
