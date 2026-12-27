import { Stack, router } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import {
  Button,
  HeaderButton,
  LoadFailed,
  Loading,
  Message,
  Problem,
  Refresh,
  Row,
  Rows,
  Section,
} from '@/ui';
import { useUi } from '@/ui-theme';
import { useAction } from '@/use-action';
import { useLoad } from '@/use-load';

export default function Groups() {
  const { t, app, user } = useApp();
  if (user) return <MyGroups key={user.id} />;
  return (
    <Message
      icon="group"
      title={t('groups.subtitle')}
      text={app.signInGroups}
      action={{ title: t('nav.login'), onPress: () => router.push('/login') }}
    />
  );
}

function MyGroups() {
  const { t } = useApp();
  const { styles } = useUi();
  const load = useCallback(async () => {
    const [groups, invitations] = await Promise.all([
      ask(api.GET('/v1/me/groups')),
      ask(api.GET('/v1/me/invitations')),
    ]);
    return { groups, invitations: invitations.filter((i) => i.status === 'pending') };
  }, []);
  const { data, error, refreshing, refresh, reload } = useLoad(load);
  const action = useAction();
  const create = () => router.push('/groups/new');

  const header = (
    <Stack.Screen
      options={{
        headerRight: () => <HeaderButton icon="add" label={t('groups.create')} onPress={create} />,
      }}
    />
  );
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const answer = (id: string, groupId: string, accept: boolean) =>
    void action.run(async () => {
      const path = { params: { path: { id } } };
      await ask(
        accept
          ? api.POST('/v1/invitations/{id}/accept', path)
          : api.POST('/v1/invitations/{id}/decline', path),
      );
      if (accept) router.push(`/groups/${groupId}`);
      await reload();
    });

  return (
    <>
      {header}
      <ScrollView
        style={styles.screen}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
      >
        <Problem error={action.error} />
        {data.invitations.map((invitation) => (
          <Section key={invitation.id}>
            <Text style={styles.body}>
              {t('groups.invitedBy', {
                name: invitation.inviterName,
                group: invitation.groupName,
              })}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                style={{ flex: 1 }}
                title={t('common.accept')}
                busy={action.busy}
                onPress={() => answer(invitation.id, invitation.groupId, true)}
              />
              <Button
                style={{ flex: 1 }}
                variant="quiet"
                title={t('common.decline')}
                disabled={action.busy}
                onPress={() => answer(invitation.id, invitation.groupId, false)}
              />
            </View>
          </Section>
        ))}
        {data.groups.length ? (
          <Rows>
            {data.groups.map((group) => (
              <Row
                key={group.id}
                icon="group"
                title={group.name}
                note={t('groups.members', { n: group.membersCount })}
                onPress={() => router.push(`/groups/${group.id}`)}
              />
            ))}
          </Rows>
        ) : (
          <Message
            icon="group"
            title={t('groups.empty')}
            text={t('groups.emptyText')}
            action={{ title: t('groups.create'), onPress: create }}
          />
        )}
      </ScrollView>
    </>
  );
}
