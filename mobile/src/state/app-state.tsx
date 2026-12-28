import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import { router } from 'expo-router';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { AppState, I18nManager } from 'react-native';
import type { City, Meta, Session as Tokens, User } from '#lib/api/types.js';
import { type Locale, type Translate, isLocale, translator } from '#lib/i18n/translate.js';
import { api, ask, session } from '@/api';
import { type AppMessages, appMessages } from '@/domain/messages';

interface App {
  ready: boolean;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** A text the website has too. */
  t: Translate;
  /** A text only the app has. */
  app: AppMessages;
  user: User | null;
  signIn: (tokens: Tokens) => Promise<void>;
  signOut: () => Promise<void>;
  /** True when signed in; otherwise opens the sign-in page and answers false. */
  withAccount: () => boolean;
  cities: City[];
  meta: Meta | null;
  unread: number;
  refreshUnread: () => Promise<void>;
}

const AppContext = createContext<App | null>(null);
const LOCALE_KEY = 'moulballon_locale';
const REFERENCE_KEY = 'moulballon_reference';

const isRtl = (locale: Locale) => locale === 'ar';

function phoneLocale(): Locale {
  const code = getLocales()[0]?.languageCode;
  return isLocale(code) ? code : 'fr';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [locale, setLocaleState] = useState<Locale>(phoneLocale);
  const [reference, setReference] = useState<{ cities: City[]; meta: Meta | null }>({
    cities: [],
    meta: null,
  });
  const [unread, setUnread] = useState(0);
  const user = useSyncExternalStore(session.subscribe, session.getUser);
  const userId = user?.id;

  useEffect(() => {
    (async () => {
      try {
        const [saved, known] = await Promise.all([
          AsyncStorage.getItem(LOCALE_KEY),
          AsyncStorage.getItem(REFERENCE_KEY),
          session.restore(),
        ]);
        if (isLocale(saved)) setLocaleState(saved);
        if (known) setReference(JSON.parse(known) as { cities: City[]; meta: Meta });
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Cities and options change rarely: last time's do until the new ones arrive.
  useEffect(() => {
    if (!ready) return;
    Promise.all([ask(api.GET('/v1/cities')), ask(api.GET('/v1/meta'))])
      .then(([cities, meta]) => {
        setReference({ cities, meta });
        return AsyncStorage.setItem(REFERENCE_KEY, JSON.stringify({ cities, meta }));
      })
      .catch(() => undefined);
  }, [ready]);

  const refreshUnread = useCallback(async () => {
    if (!session.user) return setUnread(0);
    try {
      setUnread((await ask(api.GET('/v1/notifications/unread-count'))).count);
    } catch {
      // The number is a detail: it comes back with the connection.
    }
  }, []);

  // When someone signs in, and each time the app comes back to the front.
  useEffect(() => {
    if (!ready) return;
    void refreshUnread();
    if (!userId) return;
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshUnread();
    });
    return () => listener.remove();
  }, [ready, userId, refreshUnread]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    const saved = AsyncStorage.setItem(LOCALE_KEY, next).catch(() => undefined);
    // E-mails and notifications follow the language too.
    const told = session.user
      ? ask(api.PATCH('/v1/me', { body: { locale: next } }))
          .then((me) => session.setUser(me))
          .catch(() => undefined)
      : undefined;
    // The layout direction is set when the app starts, so turn it around and start again.
    if (I18nManager.isRTL !== isRtl(next)) {
      I18nManager.allowRTL(isRtl(next));
      I18nManager.forceRTL(isRtl(next));
      void Promise.all([saved, told]).then(() => reloadAppAsync('layout direction'));
    }
  }, []);

  const value = useMemo<App>(
    () => ({
      ready,
      locale,
      setLocale,
      t: translator(locale),
      app: appMessages[locale],
      user,
      signIn: (tokens) => session.start(tokens),
      signOut: () => session.end(),
      withAccount: () => {
        if (session.user) return true;
        router.push('/login');
        return false;
      },
      ...reference,
      unread: user ? unread : 0,
      refreshUnread,
    }),
    [ready, locale, setLocale, user, reference, unread, refreshUnread],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): App {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp must be used inside AppProvider');
  return app;
}
