import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data for a screen, again each time the screen comes back to the front, and keeps the last
 * good answer meanwhile. `load` must be stable (wrap it in `useCallback`); a new `load` starts over,
 * and answers that arrive late are dropped.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data: T | null; error: unknown }>({
    data: null,
    error: null,
  });
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const data = await load();
      if (mine === latest.current) setState({ data, error: null });
    } catch (error) {
      if (mine === latest.current) setState((now) => ({ ...now, error }));
    }
  }, [load]);

  const again = useRef<(() => Promise<void>) | null>(null);
  useEffect(() => {
    void reload().then(() => {
      again.current = reload;
    });
    // Whatever is still on its way no longer matters once this screen or `load` is gone.
    const requests = latest;
    return () => {
      requests.current++;
      again.current = null;
    };
  }, [reload]);
  // Only once there is a first answer: a screen that has just opened is on its way already, and one
  // that opens with the other side of the app never hears that it came to the front.
  useFocusEffect(
    useCallback(() => {
      void again.current?.();
    }, []),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  /** Shows an answer the API gave to an action, without asking again. */
  const setData = useCallback((data: T) => {
    latest.current++;
    setState({ data, error: null });
  }, []);

  return { ...state, refreshing, refresh, reload, setData };
}

export interface Page<T> {
  items: T[];
  nextOffset: number | null;
}

/** A list that grows as it is scrolled. `load` must be stable. */
export function usePages<T extends { id: string }>(load: (offset: number) => Promise<Page<T>>) {
  const first = useCallback(() => load(0), [load]);
  const { data, setData, ...rest } = useLoad(first);
  const loading = useRef(false);
  // Filters that change while a page is on its way make that page useless.
  const wanted = useRef(load);
  useEffect(() => {
    wanted.current = load;
  }, [load]);

  const more = useCallback(async () => {
    if (loading.current || data?.nextOffset == null) return;
    loading.current = true;
    try {
      const next = await load(data.nextOffset);
      if (wanted.current !== load) return;
      const known = new Set(data.items.map((item) => item.id));
      // Something new at the top shifts the pages, so an item can come twice.
      setData({
        items: [...data.items, ...next.items.filter((item) => !known.has(item.id))],
        nextOffset: next.nextOffset,
      });
    } catch {
      // Scrolling again tries again.
    } finally {
      loading.current = false;
    }
  }, [data, load, setData]);

  return { ...rest, items: data?.items ?? null, more, hasMore: data?.nextOffset != null };
}
