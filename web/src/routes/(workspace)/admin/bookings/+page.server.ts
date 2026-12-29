import type { Actions, PageServerLoad } from './$types';
import { bookingStatuses } from '#lib/bookings.js';
import { adminChange } from '#lib/server/admin.js';
import { createApi, must } from '#lib/server/api.js';
import { optStr, str } from '#lib/server/forms.js';
import { requireAdmin } from '#lib/server/guards.js';
import { choice, listQuery } from '#lib/server/lists.js';

export const load: PageServerLoad = async ({ locals, url }) => {
  requireAdmin(locals, url);
  const query = {
    ...listQuery(url),
    status: choice(url, 'status', bookingStatuses),
    refundDue: choice(url, 'refundDue', ['1']) ? true : undefined,
  };
  const r = await createApi(locals.token, locals.locale).GET('/v1/admin/bookings', {
    params: { query },
  });
  return { list: must(r), query };
};

export const actions: Actions = {
  cancel: (event) =>
    adminChange(event, (api, fd) =>
      api.POST('/v1/bookings/{id}/cancel', {
        params: { path: { id: str(fd, 'id') } },
        body: { reason: optStr(fd, 'reason') },
      }),
    ),
  refunded: (event) =>
    adminChange(event, (api, fd) =>
      api.POST('/v1/admin/bookings/{id}/refunded', { params: { path: { id: str(fd, 'id') } } }),
    ),
};
