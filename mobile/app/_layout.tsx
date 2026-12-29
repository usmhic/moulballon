import '@/setup';
import { Archivo_800ExtraBold } from '@expo-google-fonts/archivo/800ExtraBold';
import { Cairo_800ExtraBold } from '@expo-google-fonts/cairo/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, LocaleProvider, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppProvider, useApp } from '@/state/app-state';
import { useUi } from '@/ui';
import { useScreenOptions } from '@/ui/screen-options';

void SplashScreen.preventAutoHideAsync();

function Screens() {
  const { ready, t, app, home } = useApp();
  const { colors, isDark, rtl } = useUi();
  const screenOptions = useScreenOptions();
  const [fontsReady, fontsFailed] = useFonts({ Archivo_800ExtraBold, Cairo_800ExtraBold });
  const show = ready && (fontsReady || fontsFailed !== null);
  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);
  if (!show) return null;

  const base = isDark ? DarkTheme : DefaultTheme;
  return (
    <LocaleProvider direction={rtl ? 'rtl' : 'ltr'}>
      <ThemeProvider
        value={{
          ...base,
          colors: {
            ...base.colors,
            primary: colors.pitch,
            background: colors.ground,
            card: colors.ground,
            text: colors.ink,
            border: colors.line,
          },
        }}
      >
        <Stack screenOptions={screenOptions}>
          {/* One of these three is where the app opens. Changing `home` puts the next in its place. */}
          <Stack.Protected guard={home === '(tabs)'} redirectTo={home}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('app.name') }} />
          </Stack.Protected>
          <Stack.Protected guard={home === 'welcome'} redirectTo={home}>
            <Stack.Screen name="welcome" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={home === 'owner/(tabs)'} redirectTo={home}>
            <Stack.Screen
              name="owner/(tabs)"
              options={{ headerShown: false, title: t('owner.title') }}
            />
            <Stack.Screen name="owner/venues/new" options={{ title: t('owner.addVenue') }} />
            <Stack.Screen name="owner/venues/[id]/index" options={{ title: '' }} />
            <Stack.Screen
              name="owner/venues/[id]/details"
              options={{ title: t('owner.tab.details') }}
            />
            <Stack.Screen name="owner/venues/[id]/pitches/[pitch]" options={{ title: '' }} />
            <Stack.Screen
              name="owner/venues/[id]/hours"
              options={{ title: t('owner.tab.hours') }}
            />
            <Stack.Screen
              name="owner/venues/[id]/photos"
              options={{ title: t('owner.tab.photos') }}
            />
            <Stack.Screen
              name="owner/venues/[id]/closures"
              options={{ title: t('owner.tab.closures') }}
            />
          </Stack.Protected>
          <Stack.Screen name="owner/start" options={{ title: t('home.owners.cta') }} />
          <Stack.Screen name="games/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="games/[id]/edit" options={{ title: t('game.edit') }} />
          <Stack.Screen
            name="games/[id]/invite"
            options={{ title: t('game.invite'), presentation: 'modal' }}
          />
          <Stack.Screen name="games/new" options={{ title: t('game.new.title') }} />
          <Stack.Screen name="venues/[id]" options={{ title: '' }} />
          <Stack.Screen name="bookings/index" options={{ title: t('bookings.title') }} />
          {/* Coming back from paying opens the booking by its address too: once is enough. */}
          <Stack.Screen
            name="bookings/[id]"
            dangerouslySingular
            options={{ title: t('booking.title') }}
          />
          <Stack.Screen name="groups/new" options={{ title: t('groups.create') }} />
          <Stack.Screen name="groups/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="groups/[id]/edit" options={{ title: t('groups.tab.settings') }} />
          <Stack.Screen name="groups/[id]/schedule" options={{ title: t('groups.newSchedule') }} />
          <Stack.Screen
            name="groups/[id]/invite"
            options={{ title: t('groups.invitePlayers'), presentation: 'modal' }}
          />
          <Stack.Screen name="invite/[code]" options={{ title: '' }} />
          <Stack.Screen name="players/index" options={{ title: t('players.title') }} />
          <Stack.Screen name="players/[id]" options={{ title: '' }} />
          <Stack.Screen name="connections" options={{ title: t('connections.title') }} />
          <Stack.Screen name="notifications" options={{ title: t('notifications.title') }} />
          <Stack.Screen name="settings" options={{ title: t('settings.profile') }} />
          <Stack.Screen name="account" options={{ title: app.account }} />
          <Stack.Screen name="login" options={{ title: '', presentation: 'modal' }} />
          <Stack.Screen
            name="forgot"
            options={{ title: t('auth.forgot.title'), presentation: 'modal' }}
          />
        </Stack>
      </ThemeProvider>
    </LocaleProvider>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="auto" />
      <Screens />
    </AppProvider>
  );
}
