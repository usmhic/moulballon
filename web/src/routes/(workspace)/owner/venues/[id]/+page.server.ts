import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { components } from '#lib/api/schema.js';
import { createApi, failed, maybe, must } from '#lib/server/api.js';
import { requireOwner } from '#lib/server/guards.js';
import { bool, cents, int, localDateTime, str } from '#lib/server/forms.js';
import { forwardImage } from '#lib/server/upload.js';
import { venueInput } from '#lib/server/venueForm.js';

type S = components['schemas'];
const tabs = ['details', 'pitches', 'hours', 'photos', 'closures'] as const;

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const user = requireOwner(locals, url);
  const api = createApi(locals.token, locals.locale);
  const venue = must(await api.GET('/v1/venues/{id}', { params: { path: { id: params.id } } }));
  if (venue.ownerId !== user.id && user.role !== 'admin') redirect(303, '/owner');
  const tab = tabs.find((t) => t === url.searchParams.get('tab')) ?? 'details';
  const [meta, cities] = await Promise.all([
    api.GET('/v1/meta'),
    tab === 'details' ? api.GET('/v1/cities') : null,
  ]);
  const closures =
    tab === 'closures'
      ? (
          await Promise.all(
            venue.pitches.map(async (p) =>
              (
                maybe(
                  await api.GET('/v1/pitches/{id}/closures', { params: { path: { id: p.id } } }),
                ) ?? []
              ).map((c) => ({ ...c, pitchName: p.name })),
            ),
          )
        )
          .flat()
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      : [];
  return {
    venue,
    tab,
    meta: must(meta),
    cities: cities ? must(cities) : [],
    closures,
    created: url.searchParams.has('created'),
  };
};

const api = (locals: App.Locals) => createApi(locals.token, locals.locale);
const ok = (r: { response: Response }) => r.response.ok;

function pitchInput(fd: FormData): S['PitchInput'] {
  const slot = int(fd, 'slotMinutes');
  return {
    name: str(fd, 'name'),
    format: str(fd, 'format') as S['Format'],
    surface: str(fd, 'surface') as S['Surface'],
    covered: bool(fd, 'covered'),
    lit: bool(fd, 'lit'),
    pricePerHourCents: cents(fd, 'price'),
    slotMinutes: slot === 60 || slot === 90 || slot === 120 ? slot : 60,
    // Only the form of an existing pitch has this one: a new pitch is always open.
    active: fd.has('active') ? fd.getAll('active').includes('1') : undefined,
  };
}

export const actions: Actions = {
  update: async ({ locals, params, request, url }) => {
    requireOwner(locals, url);
    const body = venueInput(await request.formData());
    const r = await api(locals).PATCH('/v1/venues/{id}', {
      params: { path: { id: params.id } },
      body,
    });
    if (!r.data) return failed(r, { ...body, form: 'details' });
    return { ok: true, form: 'details' };
  },
  status: async ({ locals, params, request, url }) => {
    requireOwner(locals, url);
    const status =
      str(await request.formData(), 'status') === 'published'
        ? ('published' as const)
        : ('draft' as const);
    const r = await api(locals).PATCH('/v1/venues/{id}', {
      params: { path: { id: params.id } },
      body: { status },
    });
    if (!r.data) return failed(r, { form: 'status' });
    return { ok: true, form: 'status', status };
  },
  addPitch: async ({ locals, params, request, url }) => {
    requireOwner(locals, url);
    const body = pitchInput(await request.formData());
    const r = await api(locals).POST('/v1/venues/{id}/pitches', {
      params: { path: { id: params.id } },
      body,
    });
    if (!r.data) return failed(r, { ...body, form: 'addPitch' });
    return { ok: true, form: 'addPitch' };
  },
  updatePitch: async ({ locals, request, url }) => {
    requireOwner(locals, url);
    const fd = await request.formData();
    const id = str(fd, 'pitchId');
    const r = await api(locals).PATCH('/v1/pitches/{id}', {
      params: { path: { id } },
      body: pitchInput(fd),
    });
    if (!r.data) return failed(r, { form: `pitch:${id}` });
    return { ok: true, form: `pitch:${id}` };
  },
  deletePitch: async ({ locals, request, url }) => {
    requireOwner(locals, url);
    const id = str(await request.formData(), 'pitchId');
    const r = await api(locals).DELETE('/v1/pitches/{id}', { params: { path: { id } } });
    if (!ok(r)) return failed(r, { form: `pitch:${id}` });
    return { ok: true };
  },
  hours: async ({ locals, params, request, url }) => {
    requireOwner(locals, url);
    const fd = await request.formData();
    const hours: S['OpeningHours'][] = [];
    for (let wd = 0; wd < 7; wd++) {
      if (!bool(fd, `open${wd}`)) continue;
      hours.push({
        weekday: wd,
        opensAt: str(fd, `opens${wd}`),
        closesAt: str(fd, `closes${wd}`) === '00:00' ? '24:00' : str(fd, `closes${wd}`),
      });
    }
    const r = await api(locals).PUT('/v1/venues/{id}/hours', {
      params: { path: { id: params.id } },
      body: { hours },
    });
    if (!ok(r)) return failed(r, { form: 'hours' });
    return { ok: true, form: 'hours' };
  },
  upload: async ({ locals, params, request, url }) => {
    requireOwner(locals, url);
    const res = await forwardImage(
      locals.token,
      locals.locale,
      `/v1/venues/${encodeURIComponent(params.id)}/photos`,
      (await request.formData()).get('file'),
    );
    return res.failure ?? { ok: true, form: 'photos' };
  },
  deletePhoto: async ({ locals, params, request, url }) => {
    requireOwner(locals, url);
    const photoId = str(await request.formData(), 'photoId');
    const r = await api(locals).DELETE('/v1/venues/{id}/photos/{photoId}', {
      params: { path: { id: params.id, photoId } },
    });
    if (!ok(r)) return failed(r, { form: 'photos' });
    return { ok: true };
  },
  addClosure: async ({ locals, request, url }) => {
    requireOwner(locals, url);
    const fd = await request.formData();
    const startsAt = localDateTime(fd, 'startsAt');
    const endsAt = localDateTime(fd, 'endsAt');
    if (!startsAt || !endsAt)
      return fail(422, {
        code: 'validation_failed',
        message: '',
        fields: { startsAt: 'required' },
        values: { form: 'closure' },
      });
    const pitchIds =
      str(fd, 'pitchId') === 'all' ? fd.getAll('allPitches').map(String) : [str(fd, 'pitchId')];
    for (const id of pitchIds) {
      const r = await api(locals).POST('/v1/pitches/{id}/closures', {
        params: { path: { id } },
        body: { startsAt, endsAt, reason: str(fd, 'reason') },
      });
      if (!ok(r)) return failed(r, { form: 'closure' });
    }
    return { ok: true, form: 'closure' };
  },
  deleteClosure: async ({ locals, request, url }) => {
    requireOwner(locals, url);
    const fd = await request.formData();
    const r = await api(locals).DELETE('/v1/pitches/{id}/closures/{closureId}', {
      params: { path: { id: str(fd, 'pitchId'), closureId: str(fd, 'closureId') } },
    });
    if (!ok(r)) return failed(r, { form: 'closure' });
    return { ok: true };
  },
};
