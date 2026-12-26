import type { RequestHandler } from './$types';
import { offlinePage } from '#lib/server/offline.js';

export const GET: RequestHandler = ({ locals }) =>
  new Response(offlinePage(locals.locale), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
