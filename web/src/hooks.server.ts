import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { createApi, maybe } from '#lib/server/api.js';
import { withClientAddress } from '#lib/server/client.js';
import { accessToken, clearSession } from '#lib/server/session.js';
import { isLocale, negotiate } from '#lib/i18n/index.js';

export const handle: Handle = ({ event, resolve }) => {
  let address: string | null = null;
  try {
    address = event.getClientAddress();
  } catch {
    // Not available in every environment (e.g. some test runners).
  }
  return withClientAddress(address, () => handleRequest({ event, resolve }));
};

const handleRequest: Handle = async ({ event, resolve }) => {
  const cookieLocale = event.cookies.get('mb_locale');
  event.locals.locale = isLocale(cookieLocale)
    ? cookieLocale
    : negotiate(event.request.headers.get('accept-language'));
  event.locals.user = null;
  event.locals.token = null;

  if (!event.url.pathname.startsWith('/healthz')) {
    const token = await accessToken(event.cookies);
    if (token) {
      const res = await createApi(token, event.locals.locale).GET('/v1/me');
      const me = maybe(res);
      if (me) {
        event.locals.user = me;
        event.locals.token = token;
        if (!isLocale(cookieLocale) && isLocale(me.locale)) event.locals.locale = me.locale;
      } else if (res.response.status === 401) {
        clearSession(event.cookies);
      }
    }
  }

  const locale = event.locals.locale;
  const response = await resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace('%lang%', locale).replace('%dir%', locale === 'ar' ? 'rtl' : 'ltr'),
  });
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
  // App and framework errors (404, API errors) are expected; log the rest.
  if (kind === 'unknown') console.error(event.request.method, event.url.pathname, error);
};
