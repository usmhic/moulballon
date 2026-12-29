import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { ApiFailure, explain, isOffline } from '@/api';
import { useApp } from '@/state/app-state';
import { Icon, type IconName } from './icon';
import { Button } from './press';
import { Notice } from './surface';
import { useUi } from './use-ui';

export function Loading() {
  const { colors, styles } = useUi();
  const { app } = useApp();
  return (
    <View style={[styles.screen, styles.center]}>
      <ActivityIndicator size="large" color={colors.pitch} accessibilityLabel={app.loading} />
    </View>
  );
}

/** An empty list or a lost connection: one picture, one sentence, one action. */
export function Message({
  icon,
  color,
  title,
  text,
  children,
  action,
}: {
  icon: IconName;
  color?: string;
  title: string;
  text?: string;
  children?: ReactNode;
  action?: { title: string; onPress: () => void };
}) {
  const { colors, styles } = useUi();
  return (
    <View style={[styles.center, { flexGrow: 1, padding: 32, gap: 16 }]}>
      <Icon name={icon} size={52} color={color ?? colors.muted} />
      <Text style={[styles.h3, { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[styles.muted, { textAlign: 'center' }]}>{text}</Text> : null}
      {children}
      {action ? <Button variant="quiet" title={action.title} onPress={action.onPress} /> : null}
    </View>
  );
}

/** Something the page needs did not come: say why, and offer to try again. */
export function LoadFailed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useApp();
  const { styles } = useUi();
  const offline = isOffline(error);
  // Reached from a link or a notification without being signed in; the page loads again afterwards.
  const stranger = error instanceof ApiFailure && error.status === 401;
  return (
    <View style={styles.screen}>
      <Message
        icon={offline ? 'offline' : 'alert'}
        title={offline ? t('offline.title') : explain(t, error)}
        text={offline ? t('offline.text') : undefined}
        action={
          stranger
            ? { title: t('nav.login'), onPress: () => router.push('/login?stay=1') }
            : { title: t('common.retry'), onPress: onRetry }
        }
      />
    </View>
  );
}

/** What went wrong with the last action, if anything did. */
export function Problem({ error }: { error: unknown }) {
  const { t } = useApp();
  return error ? <Notice tone="danger" icon="alert" text={explain(t, error)} /> : null;
}

/** A page of the player's own, opened by a visitor. */
export function SignInFirst() {
  return <LoadFailed error={new ApiFailure(401, 'unauthorized', '')} onRetry={() => undefined} />;
}
