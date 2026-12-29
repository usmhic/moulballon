import type { Actions } from './$types';
import { createApi } from '#lib/server/api.js';
import { str } from '#lib/server/forms.js';

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const fd = await request.formData();
    await createApi(null, locals.locale).POST('/v1/auth/password/forgot', {
      body: { email: str(fd, 'email') },
    });
    return { ok: true };
  },
};
