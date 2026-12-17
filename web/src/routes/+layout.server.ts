import type { LayoutServerLoad } from './$types';
import { createApi, maybe } from '#lib/server/api.js';
import { MAP_STYLE_URL } from '#lib/server/config.js';

export const load: LayoutServerLoad = async ({ locals, depends }) => {
  depends('app:session');
  let unread = 0;
  if (locals.user) {
    const r = maybe(
      await createApi(locals.token, locals.locale).GET('/v1/notifications/unread-count'),
    );
    unread = r?.count ?? 0;
  }
  return { user: locals.user, locale: locals.locale, unread, mapStyle: MAP_STYLE_URL };
};
