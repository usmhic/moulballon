import { error, redirect } from '@sveltejs/kit';
import type { User } from '#lib/api/types.js';

/** Redirects to the login page unless signed in; returns the user. */
export function requireUser(locals: App.Locals, url: URL): User {
  if (!locals.user) redirect(303, `/login?next=${encodeURIComponent(url.pathname + url.search)}`);
  return locals.user;
}

/** Requires a venue owner's account; admins may enter too, to help with a venue. */
export function requireOwner(locals: App.Locals, url: URL): User {
  const u = requireUser(locals, url);
  if (u.role !== 'owner' && u.role !== 'admin') redirect(303, '/owner/start');
  return u;
}

/** Requires an administrator; anyone else gets a 404, so the page stays hidden. */
export function requireAdmin(locals: App.Locals, url: URL): User {
  const u = requireUser(locals, url);
  if (u.role !== 'admin') error(404, { message: 'Not found' });
  return u;
}
