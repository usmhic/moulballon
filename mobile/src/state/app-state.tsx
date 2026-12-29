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
import { type Home, type Mode, homeFor, modeFor } from '@/domain/mode';

interface App {
  ready: boolean;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** A text the website has too. */
  t: Translate;
  /** A text only the app has. */
  app: AppMessages;
  user: User | null;
  /**
   * Answers with where the app is at home now: the pages that go with the account, unless `stay` says
   * they came to finish something here.
   */
  signIn: (tokens: Tokens, options?: { stay?: boolean }) => Promise<Home>;
  signOut: () => Promise<void>;
  /** Which pages the app opens on, and the way to the others. */
  home: Home;
  setMode: (mode: Mode) => void;
  /** True when signed in; otherwise opens the sign-in page and answers false. */
  withAccount: () => boolean;
  cities: City[];
  meta: Meta | null;
  unread: number;
  refreshUnread: () => Promise<void>;
}

const AppContext = createContext<App | null>(null);
const LOCALE_KEY = 'moulballon_locale';
const MODE_KEY = 'moulballon_mode';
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
  /** Nothing until the first screen has asked. */
  const [mode, setModeState] = useState<Mode | null>(null);
  const user = useSyncExternalStore(session.subscribe, session.getUser);
  const userId = user?.id;

  useEffect(() => {
    (async () => {
      try {
        const [saved, savedMode, known] = await Promise.all([
          AsyncStorage.getItem(LOCALE_KEY),
          AsyncStorage.getItem(MODE_KEY),
          AsyncStorage.getItem(REFERENCE_KEY),
          session.restore(),
        ]);
        if (isLocale(saved)) setLocaleState(saved);
        if (savedMode === 'play' || savedMode === 'own') setModeState(savedMode);
        // They had an account before the app asked what brings them here.
        else if (session.user) setModeState(modeFor(session.user.role));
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

  const setMode = useCallback((next: Mode | null) => {
    setModeState(next);
    void (next ? AsyncStorage.setItem(MODE_KEY, next) : AsyncStorage.removeItem(MODE_KEY)).catch(
      () => undefined,
    );
  }, []);
  const home = homeFor(mode, user?.role);

  const value = useMemo<App>(
    () => ({
      ready,
      locale,
      setLocale,
      t: translator(locale),
      app: appMessages[locale],
      user,
      signIn: async (tokens, { stay = false } = {}) => {
        await session.start(tokens);
        const { role } = tokens.user;
        const next = stay ? mode : modeFor(role);
        setMode(next);
        return homeFor(next, role);
      },
      signOut: async () => {
        await session.end();
        // A player keeps browsing. The pages of a venue need its owner, so the app asks again.
        if (home === 'owner/(tabs)') setMode(null);
      },
      home,
      setMode,
      withAccount: () => {
        if (session.user) return true;
        router.push('/login?stay=1');
        return false;
      },
      ...reference,
      unread: user ? unread : 0,
      refreshUnread,
    }),
    [ready, locale, setLocale, user, mode, home, setMode, reference, unread, refreshUnread],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): App {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp must be used inside AppProvider');
  return app;
}
