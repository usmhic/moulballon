/** The address of another part of the same list, keeping what it is filtered by. */
export function pageAt(url: { readonly search: string }, offset: number): string {
  const params = new URLSearchParams(url.search);
  if (offset > 0) params.set('offset', String(offset));
  else params.delete('offset');
  return `?${params}`;
}
