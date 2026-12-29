import type { PageServerLoad } from './$types';
import { createApi, must } from '#lib/server/api.js';
import type { Position, SkillLevel } from '#lib/api/types.js';

const positions: Position[] = ['goalkeeper', 'defender', 'midfielder', 'forward'];
const levels: SkillLevel[] = ['beginner', 'intermediate', 'advanced', 'competitive'];

export const load: PageServerLoad = async ({ locals, url }) => {
  const q = url.searchParams;
  const offset = Math.max(0, Number(q.get('offset')) || 0);
  const page = must(
    await createApi(locals.token, locals.locale).GET('/v1/players', {
      params: {
        query: {
          q: q.get('q') || undefined,
          position: positions.find((p) => p === q.get('position')),
          skillLevel: levels.find((l) => l === q.get('skillLevel')),
          limit: 30,
          offset,
        },
      },
    }),
  );
  return { page, positions, levels };
};
