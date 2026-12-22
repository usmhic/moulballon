import type { Cookies } from '@sveltejs/kit';
import type { Session } from '#lib/api/types.js';
import { API_URL, COOKIE_SECURE } from './config.js';
import { forwardedHeaders } from './client.js';

const ACCESS = 'mb_access';
const REFRESH = 'mb_refresh';
const EXPIRES = 'mb_exp';
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

const base = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: COOKIE_SECURE };

/** Stores a session in httpOnly cookies; tokens never reach browser JavaScript. */
export function saveSession(cookies: Cookies, s: Session) {
  const exp = new Date(s.expiresAt).getTime();
  const accessAge = Math.max(60, Math.floor((exp - Date.now()) / 1000));
  cookies.set(ACCESS, s.accessToken, { ...base, maxAge: accessAge });
  cookies.set(EXPIRES, String(exp), { ...base, maxAge: accessAge });
  cookies.set(REFRESH, s.refreshToken, { ...base, maxAge: REFRESH_MAX_AGE });
}

/** Removes the session cookies, signing the browser out. */
export function clearSession(cookies: Cookies) {
  for (const name of [ACCESS, REFRESH, EXPIRES]) cookies.delete(name, { path: '/' });
}

/** The refresh token stored for this browser, if any. */
export function refreshToken(cookies: Cookies): string | undefined {
  return cookies.get(REFRESH);
}

// Parallel requests from one browser must not rotate the same refresh token
// twice, so refreshes are shared for a short while (single flight).
const inflight = new Map<string, { at: number; promise: Promise<Session | null> }>();

function refresh(token: string): Promise<Session | null> {
  const now = Date.now();
  for (const [k, v] of inflight) if (now - v.at > 30_000) inflight.delete(k);
  const hit = inflight.get(token);
  if (hit) return hit.promise;
  const promise = fetch(`${API_URL}/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...forwardedHeaders() },
    body: JSON.stringify({ refreshToken: token }),
  })
    .then(async (res) => (res.ok ? ((await res.json()) as Session) : null))
    .catch(() => null);
  inflight.set(token, { at: now, promise });
  return promise;
}

/**
 * Returns a valid access token for the request, refreshing it when it is about
 * to expire. Clears the cookies when the session is gone.
 */
export async function accessToken(cookies: Cookies): Promise<string | null> {
  const access = cookies.get(ACCESS);
  const exp = Number(cookies.get(EXPIRES) ?? 0);
  if (access && exp - Date.now() > 60_000) return access;
  const rt = cookies.get(REFRESH);
  if (!rt) return access ?? null;
  const s = await refresh(rt);
  if (!s) {
    clearSession(cookies);
    return null;
  }
  saveSession(cookies, s);
  return s.accessToken;
}

/** Remembers the language (scripts may read it, so it is not httpOnly). */
export function setLocaleCookie(cookies: Cookies, locale: string) {
  cookies.set('mb_locale', locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: false,
    sameSite: 'lax',
    secure: COOKIE_SECURE,
  });
}
