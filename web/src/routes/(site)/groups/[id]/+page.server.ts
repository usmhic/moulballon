import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { Format } from '#lib/api/types.js';
import type { components } from '#lib/api/schema.js';
import { createApi, failed, maybe, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { int, num, optStr, str } from '#lib/server/forms.js';

const tabs = ['games', 'members', 'schedules', 'settings'] as const;
const formats: Format[] = ['5v5', '6v6', '7v7', '8v8', '11v11'];
const levels: components['schemas']['GameSkillLevel'][] = [
  'any',
  'beginner',
  'intermediate',
  'advanced',
  'competitive',
];

export const load: PageServerLoad = async ({ locals, params, url }) => {
  requireUser(locals, url);
  const api = createApi(locals.token, locals.locale);
  const path = { params: { path: { id: params.id } } };
  const group = must(await api.GET('/v1/groups/{id}', path));
  const manager = group.myRole === 'owner' || group.myRole === 'admin';
  const tab = tabs.find((t) => t === url.searchParams.get('tab')) ?? 'games';
  const [games, members, schedules, invitations, connections, venues, cities] = await Promise.all([
    tab === 'games' ? api.GET('/v1/groups/{id}/games', path) : null,
    tab === 'members' ? api.GET('/v1/groups/{id}/members', path) : null,
    tab === 'schedules' ? api.GET('/v1/groups/{id}/schedules', path) : null,
    tab === 'members' && manager ? api.GET('/v1/groups/{id}/invitations', path) : null,
    tab === 'members' && manager ? api.GET('/v1/connections') : null,
    tab === 'schedules' && manager
      ? api.GET('/v1/venues', {
          params: {
            query: { cityId: group.cityId ?? locals.user?.cityId ?? undefined, limit: 100 },
          },
        })
      : null,
    (tab === 'settings' || tab === 'schedules') && manager ? api.GET('/v1/cities') : null,
  ]);
  const memberList = members ? must(members) : [];
  return {
    group,
    manager,
    tab,
    formats,
    levels,
    games: games ? must(games) : [],
    members: memberList,
    schedules: schedules ? must(schedules) : [],
    invitations: invitations
      ? (maybe(invitations) ?? []).filter((i) => i.status === 'pending')
      : [],
    invitable: connections
      ? (maybe(connections) ?? []).filter(
          (c) => c.status === 'accepted' && !memberList.some((m) => m.userId === c.player.id),
        )
      : [],
    venues: venues ? (maybe(venues)?.items ?? []) : [],
    cities: cities ? (maybe(cities) ?? []) : [],
  };
};

export const actions: Actions = {
  leave: async ({ locals, params, url }) => {
    const me = requireUser(locals, url);
    const r = await createApi(locals.token, locals.locale).DELETE(
      '/v1/groups/{id}/members/{userId}',
      {
        params: { path: { id: params.id, userId: me.id } },
      },
    );
    if (!r.response.ok) return failed(r);
    redirect(303, '/groups');
  },
  rotate: async ({ locals, params }) => {
    const r = await createApi(locals.token, locals.locale).POST('/v1/groups/{id}/invite-code', {
      params: { path: { id: params.id } },
    });
    if (!r.data) return failed(r);
    return { ok: true, rotated: true };
  },
  invite: async ({ locals, params, request }) => {
    const userId = str(await request.formData(), 'userId');
    const r = await createApi(locals.token, locals.locale).POST('/v1/groups/{id}/invitations', {
      params: { path: { id: params.id } },
      body: { userId },
    });
    if (!r.response.ok) return failed(r);
    return { ok: true, invited: true };
  },
  remove: async ({ locals, params, request }) => {
    const userId = str(await request.formData(), 'userId');
    const r = await createApi(locals.token, locals.locale).DELETE(
      '/v1/groups/{id}/members/{userId}',
      {
        params: { path: { id: params.id, userId } },
      },
    );
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
  role: async ({ locals, params, request }) => {
    const fd = await request.formData();
    const role = str(fd, 'role') === 'admin' ? ('admin' as const) : ('member' as const);
    const r = await createApi(locals.token, locals.locale).PATCH(
      '/v1/groups/{id}/members/{userId}',
      {
        params: { path: { id: params.id, userId: str(fd, 'userId') } },
        body: { role },
      },
    );
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
  schedule: async ({ locals, params, request }) => {
    const fd = await request.formData();
    const venueId = optStr(fd, 'venueId');
    const values = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)]));
    const r = await createApi(locals.token, locals.locale).POST('/v1/groups/{id}/schedules', {
      params: { path: { id: params.id } },
      body: {
        title: str(fd, 'title'),
        weekday: int(fd, 'weekday') ?? 0,
        startTime: str(fd, 'startTime'),
        durationMinutes: int(fd, 'durationMinutes') ?? 60,
        format: formats.find((f) => f === str(fd, 'format')) ?? '5v5',
        skillLevel: levels.find((l) => l === str(fd, 'skillLevel')),
        maxPlayers: int(fd, 'maxPlayers'),
        venueId,
        locationName: venueId ? undefined : str(fd, 'locationName'),
        lat: venueId ? undefined : num(fd, 'lat'),
        lng: venueId ? undefined : num(fd, 'lng'),
        cityId: venueId ? undefined : optStr(fd, 'cityId'),
      },
    });
    if (!r.data) return failed(r, values);
    return { ok: true, scheduled: true };
  },
  unschedule: async ({ locals, params, request }) => {
    const scheduleId = str(await request.formData(), 'scheduleId');
    const r = await createApi(locals.token, locals.locale).DELETE(
      '/v1/groups/{id}/schedules/{scheduleId}',
      {
        params: { path: { id: params.id, scheduleId } },
      },
    );
    if (!r.response.ok) return failed(r);
    return { ok: true };
  },
  update: async ({ locals, params, request }) => {
    const fd = await request.formData();
    const body = {
      name: str(fd, 'name'),
      description: str(fd, 'description'),
      cityId: optStr(fd, 'cityId') ?? null,
    };
    const r = await createApi(locals.token, locals.locale).PATCH('/v1/groups/{id}', {
      params: { path: { id: params.id } },
      body,
    });
    if (!r.data) return failed(r, body);
    return { ok: true, saved: true };
  },
  delete: async ({ locals, params }) => {
    const r = await createApi(locals.token, locals.locale).DELETE('/v1/groups/{id}', {
      params: { path: { id: params.id } },
    });
    if (!r.response.ok) return failed(r);
    redirect(303, '/groups');
  },
};
