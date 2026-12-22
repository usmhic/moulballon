import type { PageServerLoad } from './$types';
import { createApi, maybe, must } from '#lib/server/api.js';
import { chosenCity } from '#lib/cities.js';
import { addDays, localDate } from '#lib/format.js';
import { casablancaToUtc } from '#lib/server/forms.js';

const formats = ['5v5', '6v6', '7v7', '8v8', '11v11'] as const;
const levels = ['beginner', 'intermediate', 'advanced', 'competitive'] as const;

export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams;
  const lat = Number(q.get('lat'));
  const lng = Number(q.get('lng'));
  const hasPos = q.has('lat') && q.has('lng') && Number.isFinite(lat) && Number.isFinite(lng);
  const format = formats.find((f) => f === q.get('format'));
  const skillLevel = levels.find((l) => l === q.get('skillLevel'));
  const when = q.get('when') ?? '';
  const today = localDate();
  let from: string | undefined;
  let to: string | undefined;
  if (when === 'today') [from, to] = [today, addDays(today, 1)];
  if (when === 'tomorrow') [from, to] = [addDays(today, 1), addDays(today, 2)];
  if (when === 'week') [from, to] = [today, addDays(today, 7)];
  const offset = Math.max(0, Number(q.get('offset')) || 0);
  const cityId = chosenCity(q.get('city'), locals.user?.cityId);
  const api = createApi(locals.token, locals.locale);
  const cities = maybe(await api.GET('/v1/cities')) ?? [];

  const page = must(
    await api.GET('/v1/games', {
      params: {
        query: {
          cityId: hasPos ? undefined : cityId,
          lat: hasPos ? lat : undefined,
          lng: hasPos ? lng : undefined,
          radiusKm: hasPos ? 25 : undefined,
          format,
          skillLevel,
          from: from ? casablancaToUtc(`${from}T00:00`) : undefined,
          to: to ? casablancaToUtc(`${to}T00:00`) : undefined,
          hideFull: q.get('hideFull') === 'true' || undefined,
          limit: 24,
          offset,
        },
      },
    }),
  );
  return {
    page,
    offset,
    cities,
    cityId: cityId ?? 'all',
    view: q.get('view') === 'map' ? 'map' : 'list',
  };
};
