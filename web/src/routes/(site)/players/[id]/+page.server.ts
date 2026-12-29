import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { components } from '#lib/api/schema.js';
import { createApi, failed, must } from '#lib/server/api.js';
import { str } from '#lib/server/forms.js';

type Skill = components['schemas']['EndorsementSkill'];
const skills: Skill[] = [
  'passing',
  'shooting',
  'dribbling',
  'defending',
  'goalkeeping',
  'speed',
  'teamwork',
  'fair_play',
];

export const load: PageServerLoad = async ({ locals, params }) => {
  const player = must(
    await createApi(locals.token, locals.locale).GET('/v1/players/{id}', {
      params: { path: { id: params.id } },
    }),
  );
  return { player, skills };
};

const ok204 = (r: { response: Response }) => r.response.status >= 200 && r.response.status < 300;

export const actions: Actions = {
  connect: async ({ locals, params }) => {
    if (!locals.user) redirect(303, `/login?next=/players/${params.id}`);
    const r = await createApi(locals.token, locals.locale).POST('/v1/connections', {
      body: { userId: params.id },
    });
    if (!r.data) return failed(r);
    return { ok: true };
  },
  accept: async ({ locals, request }) => {
    const id = str(await request.formData(), 'connectionId');
    const r = await createApi(locals.token, locals.locale).POST('/v1/connections/{id}/accept', {
      params: { path: { id } },
    });
    if (!ok204(r)) return failed(r);
    return { ok: true };
  },
  disconnect: async ({ locals, request }) => {
    const id = str(await request.formData(), 'connectionId');
    const r = await createApi(locals.token, locals.locale).DELETE('/v1/connections/{id}', {
      params: { path: { id } },
    });
    if (!ok204(r)) return failed(r);
    return { ok: true };
  },
  endorse: async ({ locals, params, request }) => {
    if (!locals.user) redirect(303, `/login?next=/players/${params.id}`);
    const fd = await request.formData();
    const skill = skills.find((s) => s === str(fd, 'skill'));
    if (!skill) return { ok: false };
    const api = createApi(locals.token, locals.locale);
    const path = { path: { id: params.id, skill } };
    const r = str(fd, 'undo')
      ? await api.DELETE('/v1/players/{id}/endorsements/{skill}', { params: path })
      : await api.PUT('/v1/players/{id}/endorsements/{skill}', { params: path });
    if (!ok204(r)) return failed(r);
    return { ok: true };
  },
};
