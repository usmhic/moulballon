import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language } from '@/parts/account-rows';
import { useApp } from '@/state/app-state';
import { Button, ChoiceCard, Logo, Page, useUi } from '@/ui';

/** The first screen of the app: one question, and a language. */
export default function Welcome() {
  const { t, app, setMode } = useApp();
  const { styles } = useUi();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
      <Page contentInsetAdjustmentBehavior="never">
        <View style={{ flexGrow: 1, justifyContent: 'center', gap: 16, paddingVertical: 24 }}>
          <Logo height={52} />
          <View style={{ gap: 6, marginBottom: 8 }}>
            <Text accessibilityRole="header" style={styles.h1}>
              {t('home.hero.title')}
            </Text>
            <Text style={styles.body}>{app.whatBrings}</Text>
          </View>
          <ChoiceCard
            icon="ball"
            title={t('auth.role.player')}
            hint={t('auth.role.player.hint')}
            onPress={() => setMode('play')}
          />
          <ChoiceCard
            icon="pitch"
            title={t('auth.role.owner')}
            hint={t('auth.role.owner.hint')}
            onPress={() =>
              router.push({ pathname: '/login', params: { mode: 'register', role: 'owner' } })
            }
          />
          <Text style={[styles.muted, { textAlign: 'center' }]}>{app.changeLater}</Text>
          <Button variant="quiet" title={app.haveAccount} onPress={() => router.push('/login')} />
        </View>
        <Language />
      </Page>
    </View>
  );
}
