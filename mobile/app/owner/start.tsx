import { router } from 'expo-router';
import { Text } from 'react-native';
import { api, ask, session } from '@/api';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { Button, type IconName, Page, Problem, Row, Rows, useUi } from '@/ui';

const REASONS: [string, IconName][] = [
  ['calendar', 'calendar'],
  ['payments', 'card'],
  ['players', 'people'],
  ['stats', 'chart'],
];

/** A player who runs a venue too turns their account into one that can do both. */
export default function OwnerStart() {
  const { t, user, setMode } = useApp();
  const { styles } = useUi();
  const { busy, error, run } = useAction();

  const start = () => {
    if (!user)
      return router.push({ pathname: '/login', params: { mode: 'register', role: 'owner' } });
    void run(async () => {
      if (user.role === 'player')
        await session.setUser(await ask(api.PATCH('/v1/me', { body: { role: 'owner' } })));
      setMode('own');
      router.dismissTo('/');
    });
  };

  return (
    <Page>
      <Text accessibilityRole="header" style={styles.h1}>
        {t('owner.start.title')}
      </Text>
      <Text style={styles.body}>{t('owner.start.subtitle')}</Text>
      <Rows>
        {REASONS.map(([reason, icon]) => (
          <Row
            key={reason}
            icon={icon}
            title={t(`owner.start.${reason}.title`)}
            note={t(`owner.start.${reason}.text`)}
          />
        ))}
      </Rows>
      <Problem error={error} />
      <Button
        title={t(user ? 'owner.start.cta' : 'owner.start.register')}
        busy={busy}
        onPress={start}
      />
      <Text style={[styles.muted, { textAlign: 'center' }]}>{t('owner.start.note')}</Text>
    </Page>
  );
}
