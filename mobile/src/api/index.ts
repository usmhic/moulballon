import createClient from 'openapi-fetch';
import * as SecureStore from 'expo-secure-store';
import { errorMessage, type Translate } from '#lib/i18n/translate.js';
import type { paths } from '#lib/api/schema.js';
import { apiAddress } from './address';
import { type PlainRequest, Session } from './session';

export const API_URL = apiAddress(
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080',
  __DEV__,
);

export const session = new Session({
  baseUrl: API_URL,
  storage: {
    get: (key) => SecureStore.getItemAsync(key),
    // The sign-in stays on this phone: it is in no backup, and only readable while it is unlocked.
    set: (key, value) =>
      SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
    remove: (key) => SecureStore.deleteItemAsync(key),
  },
});

/** Only carries what openapi-fetch prepared: a real `Request` could be sent just once. */
class Prepared implements PlainRequest {
  method: string;
  headers: Headers;
  body?: BodyInit | null;
  constructor(
    public url: string,
    init: RequestInit = {},
  ) {
    this.method = init.method ?? 'GET';
    this.headers = new Headers(init.headers);
    this.body = init.body;
  }
}

/** The API, with the paths and types of its contract (api/openapi/openapi.yaml). */
export const api = createClient<paths>({
  baseUrl: API_URL,
  Request: Prepared as unknown as typeof Request,
  fetch: (request) => session.fetch(request as unknown as PlainRequest),
});

/** The body of a request with a photo: already a form, so the phone adds the boundary to its type. */
export const photoBody = (form: FormData) => ({
  body: form as never,
  bodySerializer: (body: unknown) => body as BodyInit,
});

/** The API said no, or did not answer at all (`offline`). */
export class ApiFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export const isOffline = (e: unknown) => e instanceof ApiFailure && e.code === 'offline';

type Answer<T> = { data?: T; error?: unknown; response: Response };

/** The data of an answer, or an `ApiFailure`. */
export async function ask<T>(request: Promise<Answer<T>>): Promise<T> {
  let answer: Answer<T>;
  try {
    answer = await request;
  } catch (e) {
    throw new ApiFailure(0, 'offline', String(e));
  }
  if (answer.response.ok) return answer.data as T;
  const { error } = (answer.error ?? {}) as {
    error?: { code?: string; message?: string; fields?: Record<string, string> };
  };
  throw new ApiFailure(
    answer.response.status,
    error?.code ?? 'generic',
    error?.message ?? '',
    error?.fields,
  );
}

/** What to tell the player about something that failed. */
export function explain(t: Translate, e: unknown): string {
  if (isOffline(e)) return `${t('offline.title')}. ${t('offline.text')}`;
  return e instanceof ApiFailure ? errorMessage(t, e.code, undefined) : t('errors.generic');
}

/** The problem with one field of a form, if the API found one. */
export function fieldError(t: Translate, e: unknown, field: string): string | undefined {
  const problem = e instanceof ApiFailure ? e.fields[field] : undefined;
  if (!problem) return undefined;
  const key = `field.${problem}`;
  const text = t(key);
  return text === key ? t('field.invalid') : text;
}
