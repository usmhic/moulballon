import { error, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApi, failed, must } from '#lib/server/api.js';
import { requireUser } from '#lib/server/guards.js';
import { cents, int, localDateTime, optStr, str } from '#lib/server/forms.js';

export const load: PageServerLoad = async ({ locals, params, url }) => {
  const user = requireUser(locals, url);
  const game = must(
    await createApi(locals.token, locals.locale).GET('/v1/games/{id}', {
      params: { path: { id: params.id } },
    }),
  );
  if (game.organizerId !== user.id && user.role !== 'admin') error(403, { message: 'Forbidden' });
  return { game };
};

export const actions: Actions = {
  default: async ({ request, locals, params, url }) => {
    requireUser(locals, url);
    const fd = await request.formData();
    const body: Record<string, unknown> = {
      title: str(fd, 'title'),
      description: str(fd, 'description'),
      skillLevel: optStr(fd, 'skillLevel'),
      maxPlayers: int(fd, 'maxPlayers'),
      pricePerPlayerCents: cents(fd, 'price') ?? 0,
    };
    if (fd.has('startsAt')) {
      body.startsAt = localDateTime(fd, 'startsAt');
      body.durationMinutes = int(fd, 'durationMinutes');
    }
    const r = await createApi(locals.token, locals.locale).PATCH('/v1/games/{id}', {
      params: { path: { id: params.id } },
      body: body as never,
    });
    if (!r.data) return failed(r);
    redirect(303, `/games/${params.id}`);
  },
};
