import type { RequestEvent } from '@sveltejs/kit';
import { createApi, failed, type Api } from './api.js';
import { requireAdmin } from './guards.js';

/** Makes a change as an admin and answers the form that asked for it. */
export async function adminChange(
  { locals, request, url }: RequestEvent,
  change: (api: Api, fd: FormData) => Promise<{ error?: unknown; response: Response }>,
) {
  requireAdmin(locals, url);
  const r = await change(createApi(locals.token, locals.locale), await request.formData());
  return r.response.ok ? { ok: true } : failed(r);
}
