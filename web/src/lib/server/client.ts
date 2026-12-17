import { AsyncLocalStorage } from 'node:async_hooks';

// The web app calls the API from the server, so without help the API would see
// every visitor as the web server's own address and its per-IP rate limits
// (sign-in, sign-up) would be shared by all users. The address of the browser
// that made the current request is kept here and forwarded to the API.

const store = new AsyncLocalStorage<{ address: string | null }>();

/** Runs `fn` with the given visitor address available to API calls. */
export function withClientAddress<T>(address: string | null, fn: () => T): T {
  return store.run({ address }, fn);
}

/** Headers that tell the API who the visitor is, when known. */
export function forwardedHeaders(): Record<string, string> {
  const address = store.getStore()?.address;
  return address ? { 'X-Forwarded-For': address } : {};
}
