import { useCallback } from 'react';
import { api, ask } from '@/api';
import { useLoad } from './use-load';

/** One venue with its pitches, hours and photos. Its owner sees it before it is published too. */
export function useVenue(id: string) {
  return useLoad(
    useCallback(() => ask(api.GET('/v1/venues/{id}', { params: { path: { id } } })), [id]),
  );
}
