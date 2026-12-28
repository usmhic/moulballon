import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Text } from 'react-native';
import type { Group } from '#lib/api/types.js';
import { api, ask } from '@/api';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useLoad } from '@/state/use-load';
import { Button, LoadFailed, Loading, Message, Page, Problem, Section, useUi } from '@/ui';

/** Where the link of a group leads. */
export default function Invite() {
  const { user, t } = useApp();
  const { code } = useLocalSearchParams<{ code: string }>();
  if (user) return <Invitation key={user.id} code={code} />;
  return (
    <Message
      icon="group"
      title={t('invite.youAreInvited')}
      action={{ title: t('nav.login'), onPress: () => router.push('/login') }}
    />
  );
}

function Invitation({ code }: { code: string }) {
  const { t } = useApp();
  const { styles } = useUi();
  const load = useCallback(
    () => ask(api.GET('/v1/invites/{code}', { params: { path: { code } } })),
    [code],
  );
  const { data: group, error, reload } = useLoad<Group>(load);
  const action = useAction();
  if (!group) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  return (
    <Page>
      <Section>
        <Text style={styles.muted}>{t('invite.youAreInvited')}</Text>
        <Text accessibilityRole="header" style={styles.h1}>
          {group.name}
        </Text>
        <Text style={styles.muted}>{t('groups.members', { n: group.membersCount })}</Text>
        {group.description ? <Text style={styles.body}>{group.description}</Text> : null}
        <Problem error={action.error} />
        <Button
          title={t('invite.join')}
          busy={action.busy}
          onPress={() =>
            void action.run(async () => {
              if (!group.myRole)
                await ask(api.POST('/v1/invites/{code}/join', { params: { path: { code } } }));
              router.replace(`/groups/${group.id}`);
            })
          }
        />
      </Section>
    </Page>
  );
}
