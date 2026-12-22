import { fail } from '@sveltejs/kit';
import { API_URL } from './config.js';

/** Largest photo the API accepts (5 MB); checked here first for a clear message. */
export const MAX_IMAGE_BYTES = 5 << 20;

/**
 * Forwards an uploaded image to an API endpoint as multipart form data.
 * Returns the parsed JSON body, or an action failure.
 */
export async function forwardImage(
  token: string | null,
  locale: string,
  path: string,
  file: FormDataEntryValue | null,
) {
  if (!(file instanceof File) || file.size === 0)
    return {
      failure: fail(422, { code: 'validation_failed', message: '', fields: { file: 'required' } }),
    };
  if (file.size > MAX_IMAGE_BYTES)
    return {
      failure: fail(413, { code: 'image_too_large', message: '', fields: { file: 'too_large' } }),
    };
  const body = new FormData();
  body.set('file', file, file.name);
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    body,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Accept-Language': locale },
  });
  if (!res.ok) {
    const e = (await res.json().catch(() => null)) as {
      error?: { code: string; message: string; fields?: Record<string, string> };
    } | null;
    return {
      failure: fail(res.status, {
        code: e?.error?.code ?? 'unavailable',
        message: e?.error?.message ?? '',
        fields: e?.error?.fields ?? {},
      }),
    };
  }
  return { ok: true as const };
}
