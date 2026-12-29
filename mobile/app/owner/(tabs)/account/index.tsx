import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { AccountRows } from '@/parts/account-rows';
import { Avatar } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { Page, Row, Rows, Section, SignInFirst, useUi } from '@/ui';

/** The owner's account, and the way to playing with it. */
export default function OwnerAccount() {
  const { t, app, user, unread, setMode } = useApp();
  const { styles } = useUi();
  if (!user) return <SignInFirst />;
  return (
    <Page>
      <Section>
        <View style={[styles.row, { gap: 14 }]}>
          <Avatar name={user.displayName} url={user.avatarUrl} size={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text accessibilityRole="header" style={styles.h2}>
              {user.displayName}
            </Text>
            <Text style={styles.muted}>{t('role.owner')}</Text>
          </View>
        </View>
      </Section>
      <Rows>
        <Row
          icon="bell"
          title={t('notifications.title')}
          value={unread ? String(unread) : undefined}
          onPress={() => router.push('/notifications')}
        />
      </Rows>
      <AccountRows
        user={user}
        change={{ icon: 'swap', title: app.toPlaying, onPress: () => setMode('play') }}
      />
    </Page>
  );
}
