import { version } from '$app/env';
import { self } from '$app/service-worker';

// Opens the app fast and gives it a page of its own without signal. Pages themselves are never
// stored: free spots and bookings must be right, and phones are shared.
const CACHE = `moulballon-${version}`;
const OFFLINE = '/offline';

/** The offline page in the language of the moment. */
const keepOfflinePage = async () => {
  const cache = await caches.open(CACHE);
  await cache.add(new Request(OFFLINE, { cache: 'reload' }));
};

self.addEventListener('install', (event) => {
  event.waitUntil(keepOfflinePage().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))),
      ),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const response = fetch(request);
    event.respondWith(
      response.catch(async () => (await caches.match(OFFLINE)) ?? Response.error()),
    );
    if (url.pathname === '/language') {
      event.waitUntil(response.then(keepOfflinePage).catch(() => undefined));
    }
  } else if (request.method === 'GET' && url.pathname.startsWith('/_app/immutable/')) {
    event.respondWith(fromCache(request));
  }
});

/** Built files never change under the same name. */
async function fromCache(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}
