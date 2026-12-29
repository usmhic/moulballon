import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { components } from '#lib/api/schema.js';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { all, int, str } from '#lib/server/forms.js';
import { clearSession, setLocaleCookie } from '#lib/server/session.js';
import { forwardImage } from '#lib/server/upload.js';

type S = components['schemas'];

export const load: PageServerLoad = async ({ locals, url }) => {
  requireUser(locals, url);
  const api = createApi(locals.token, locals.locale);
  const [meta, cities] = await Promise.all([api.GET('/v1/meta'), api.GET('/v1/cities')]);
  return { meta: must(meta), cities: must(cities), welcome: url.searchParams.has('welcome') };
};

export const actions: Actions = {
  profile: async ({ locals, request, url, cookies }) => {
    requireUser(locals, url);
    const fd = await request.formData();
    const body: S['UpdateMe'] = {
      displayName: str(fd, 'displayName'),
      phone: str(fd, 'phone'),
      bio: str(fd, 'bio'),
      cityId: str(fd, 'cityId') || undefined,
      positions: all(fd, 'positions') as S['Position'][],
      skillLevel: str(fd, 'skillLevel') as S['SkillLevel'],
      experienceYears: int(fd, 'experienceYears') ?? 0,
      preferredFoot: str(fd, 'preferredFoot') as S['UpdateMe']['preferredFoot'],
      locale: str(fd, 'locale') as S['Locale'],
    };
    const r = await createApi(locals.token, locals.locale).PATCH('/v1/me', { body });
    if (!r.data) return failed(r, { ...body, form: 'profile' });
    setLocaleCookie(cookies, r.data.locale);
    return { ok: true, form: 'profile' };
  },
  avatar: async ({ locals, request, url }) => {
    requireUser(locals, url);
    const res = await forwardImage(
      locals.token,
      locals.locale,
      '/v1/me/avatar',
      (await request.formData()).get('file'),
    );
    return res.failure ?? { ok: true, form: 'avatar' };
  },
  password: async ({ locals, request, url }) => {
    requireUser(locals, url);
    const fd = await request.formData();
    const r = await createApi(locals.token, locals.locale).POST('/v1/me/password', {
      body: { currentPassword: str(fd, 'currentPassword'), newPassword: str(fd, 'newPassword') },
    });
    if (!r.response.ok) return failed(r, { form: 'password' });
    return { ok: true, form: 'password' };
  },
  owner: async ({ locals, url }) => {
    requireUser(locals, url);
    const r = await createApi(locals.token, locals.locale).PATCH('/v1/me', {
      body: { role: 'owner' },
    });
    if (!r.data) return failed(r, { form: 'owner' });
    redirect(303, '/owner/venues/new');
  },
  delete: async ({ locals, request, url, cookies }) => {
    requireUser(locals, url);
    const fd = await request.formData();
    const r = await createApi(locals.token, locals.locale).DELETE('/v1/me', {
      body: { password: str(fd, 'password') },
    });
    if (!r.response.ok) return failed(r, { form: 'delete' });
    clearSession(cookies);
    redirect(303, '/?deleted=1');
  },
};
