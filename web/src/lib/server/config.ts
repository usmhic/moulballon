// Server-side configuration, read from the environment (see web/.env.example).
const env = process.env;

/** Base URL the SvelteKit server uses to reach the API (internal network). */
export const API_URL = (env.API_URL ?? 'http://localhost:8080').replace(/\/$/, '');

/** MapLibre style URL. OpenFreeMap needs no key; self-host tiles if you prefer. */
export const MAP_STYLE_URL = env.MAP_STYLE_URL ?? 'https://tiles.openfreemap.org/styles/liberty';

/** Send cookies with the Secure flag. Defaults to true unless ORIGIN is plain http. */
export const COOKIE_SECURE = env.COOKIE_SECURE
  ? env.COOKIE_SECURE === 'true'
  : !(env.ORIGIN ?? 'http://localhost').startsWith('http://');

/** Public link to the source code, shown on the About page when set. */
export const SOURCE_URL = env.SOURCE_URL ?? '';
