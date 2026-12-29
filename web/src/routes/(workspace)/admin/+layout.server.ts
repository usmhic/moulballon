import type { LayoutServerLoad } from './$types';
import { createApi, must } from '#lib/server/api.js';
import { requireAdmin } from '#lib/server/guards.js';

/** The figures of the first page, and what waits: the menu shows that on every page. */
export const load: LayoutServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  // Reading the path makes the figures fresh each time the admin opens another page.
  void url.pathname;
  const api = createApi(locals.token, locals.locale);
  return { overview: must(await api.GET('/v1/admin/overview')) };
};
