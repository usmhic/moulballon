import type { PageServerLoad } from './$types';
import { createApi, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireUser(locals, url);
  const past = url.searchParams.get('past') === '1';
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);
  const page = must(
    await createApi(locals.token, locals.locale).GET('/v1/me/bookings', {
      params: { query: { past, limit: 20, offset } },
    }),
  );
  return { page, past };
};
