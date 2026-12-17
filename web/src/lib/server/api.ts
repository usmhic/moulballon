import createClient, { type Middleware } from 'openapi-fetch';
import { error, fail, type ActionFailure } from '@sveltejs/kit';
import type { paths } from '#lib/api/schema.js';
import type { ApiError } from '#lib/api/types.js';
import { forwardedHeaders } from './client.js';
import { API_URL } from './config.js';

export type Api = ReturnType<typeof createApi>;

/** Creates a typed API client acting on behalf of the signed-in user (if any). */
export function createApi(token: string | null, locale = 'fr', fetchImpl: typeof fetch = fetch) {
  const client = createClient<paths>({ baseUrl: API_URL, fetch: fetchImpl });
  const auth: Middleware = {
    onRequest({ request }) {
      if (token) request.headers.set('Authorization', `Bearer ${token}`);
      request.headers.set('Accept-Language', locale);
      for (const [k, v] of Object.entries(forwardedHeaders())) request.headers.set(k, v);
      return request;
    },
  };
  client.use(auth);
  return client;
}

type Result<T> = { data?: T; error?: unknown; response: Response };

function apiError(e: unknown): ApiError {
  const body = e as { error?: ApiError } | undefined;
  return (
    body?.error ?? { code: 'unavailable', message: 'The service is unavailable, please retry.' }
  );
}

/** Returns the data of a call, or renders the matching error page. */
export function must<T>(r: Result<T>): T {
  if (r.error !== undefined || r.data === undefined) {
    if (r.response.status === 204) return undefined as T;
    const e = apiError(r.error);
    error(r.response.status >= 400 ? r.response.status : 502, { message: e.message, code: e.code });
  }
  return r.data;
}

/** Returns the data of a call, or null on any error (optional page sections). */
export function maybe<T>(r: Result<T>): T | null {
  return r.error === undefined && r.data !== undefined ? r.data : null;
}

export type FormFailure = {
  code: string;
  message: string;
  fields: Record<string, string>;
  values?: Record<string, unknown>;
};

/** Turns a failed API call into a form action failure, keeping what the user typed. */
export function failed(
  r: { error?: unknown; response: Response },
  values?: Record<string, unknown>,
): ActionFailure<FormFailure> {
  const e = apiError(r.error);
  return fail(r.response.status >= 400 ? r.response.status : 502, {
    code: e.code,
    message: e.message,
    fields: e.fields ?? {},
    values,
  });
}
