// Reads what a list is filtered by from the address of its page.

const PAGE_SIZE = 30;

/** The search words and the place in the list. */
export function listQuery(url: URL) {
  return {
    q: url.searchParams.get('q')?.trim() || undefined,
    limit: PAGE_SIZE,
    offset: Math.max(0, Math.trunc(Number(url.searchParams.get('offset'))) || 0),
  };
}

/** The value of a filter, when it is one of those the list knows. */
export function choice<T extends string>(url: URL, name: string, values: readonly T[]) {
  return values.find((v) => v === url.searchParams.get(name));
}
