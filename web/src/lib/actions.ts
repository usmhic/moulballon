/**
 * Returns the address of the named form action on the current page, keeping
 * the page's own query string (tab, filters, date...).
 *
 * A plain `action="?/name"` posts to the page without its query string, and
 * SvelteKit then shows the page at that address: an owner who uploads a photo
 * on the Photos tab would land back on the first tab.
 */
export function actionUrl(url: { readonly search: string }, name: string): string {
  const params = new URLSearchParams(url.search);
  for (const key of [...params.keys()]) if (key.startsWith('/')) params.delete(key);
  const query = params.toString();
  return `?${query ? `${query}&` : ''}/${name}`;
}
