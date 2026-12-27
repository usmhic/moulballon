import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import type { Group, GroupMember, Schedule } from '#lib/api/types.js';
import { weekdayName } from '#lib/format.js';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { GameCard, PlayerRow } from '@/cards';
import { sharePage } from '@/links';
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

const TABS = ['games', 'members', 'schedules'] as const;
type Tab = (typeof TABS)[number];

export default function GroupPage() {
  const { id, tab: first } = useLocalSearchParams<{ id: string; tab?: string }>();
  const { t, locale } = useApp();
  const { colors, styles, isDark } = useUi();
  const [tab, setTab] = useState<Tab>(TABS.find((x) => x === first) ?? 'games');
  const load = useCallback(async () => {
    const path = { params: { path: { id } } };
    const [group, games, members, schedules] = await Promise.all([
      ask(api.GET('/v1/groups/{id}', path)),
      ask(api.GET('/v1/groups/{id}/games', path)),
      ask(api.GET('/v1/groups/{id}/members', path)),
      ask(api.GET('/v1/groups/{id}/schedules', path)),
    ]);
    return { group, games, members, schedules };
  }, [id]);
  const { data, error, refreshing, refresh, reload } = useLoad(load);
  const removal = useAction();
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const { group, games, members, schedules } = data;
  const manager = group.myRole === 'owner' || group.myRole === 'admin';

  const unschedule = (schedule: Schedule) =>
    Alert.alert(t('common.delete'), schedule.title, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () =>
          void removal.run(async () => {
            await ask(
              api.DELETE('/v1/groups/{id}/schedules/{scheduleId}', {
                params: { path: { id, scheduleId: schedule.id } },
              }),
            );
            await reload();
          }),
      },
    ]);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: manager
            ? () => (
                <HeaderButton
                  icon="settings"
                  label={t('groups.tab.settings')}
                  onPress={() => router.push(`/groups/${id}/edit`)}
                />
              )
            : undefined,
        }}
      />
      <ScrollView
        style={styles.screen}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
      >
        <View style={{ gap: 6 }}>
          <Text accessibilityRole="header" style={styles.h1}>
            {group.name}
          </Text>
          <Text style={styles.muted}>{t('groups.members', { n: group.membersCount })}</Text>
          {group.description ? <Text style={styles.body}>{group.description}</Text> : null}
        </View>
        <SegmentedControl
          values={TABS.map((x) => t(`groups.tab.${x}`))}
          selectedIndex={TABS.indexOf(tab)}
          appearance={isDark ? 'dark' : 'light'}
          tintColor={process.env.EXPO_OS === 'android' ? colors.pitchFill : undefined}
          onChange={(e) => setTab(TABS[e.nativeEvent.selectedSegmentIndex] ?? 'games')}
        />
        {tab === 'games' ? (
          <>
            <Button
              icon="add"
              variant="quiet"
              title={t('groups.newGame')}
              onPress={() => router.push({ pathname: '/games/new', params: { group: id } })}
            />
            {games.length ? (
              games.map((game) => <GameCard key={game.id} game={game} />)
            ) : (
              <Message icon="ball" title={t('groups.noGames')} text={t('groups.noGamesText')} />
            )}
          </>
        ) : tab === 'members' ? (
          <Members group={group} members={members} manager={manager} reload={reload} />
        ) : (
          <>
            <Text style={styles.muted}>{t('groups.schedulesHint')}</Text>
            <Problem error={removal.error} />
            {schedules.length ? (
              <Rows>
                {schedules.map((s) => (
                  <Row
                    key={s.id}
                    icon="repeat"
                    title={s.title}
                    note={`${t('groups.every', {
                      day: weekdayName(s.weekday, locale),
                      time: s.startTime,
                    })} · ${s.locationName} · ${s.format}`}
                    buttons={
                      manager ? (
                        <HeaderButton
                          icon="delete"
                          label={`${t('common.delete')}: ${s.title}`}
                          onPress={() => unschedule(s)}
                        />
                      ) : undefined
                    }
                  />
                ))}
              </Rows>
            ) : (
              <Message icon="repeat" title={t('groups.noSchedules')} />
            )}
            {manager ? (
              <Button
                icon="add"
                variant="quiet"
                title={t('groups.newSchedule')}
                onPress={() => router.push(`/groups/${id}/schedule`)}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </>
  );
}

function Members({
  group,
  members,
  manager,
  reload,
}: {
  group: Group;
  members: GroupMember[];
  manager: boolean;
  reload: () => Promise<void>;
}) {
  const { t, user } = useApp();
  const { styles } = useUi();
  const { busy, error, run } = useAction();
  const code = group.inviteCode;
  const member = (userId: string) => ({ params: { path: { id: group.id, userId } } });

  const leave = () =>
    Alert.alert(t('groups.leave'), group.name, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('groups.leave'),
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await ask(api.DELETE('/v1/groups/{id}/members/{userId}', member(user?.id ?? '')));
            router.dismissTo('/groups');
          }),
      },
    ]);

  /** What a manager can do with a member; the owner stays. */
  const manage = (m: GroupMember) =>
    Alert.alert(m.displayName, t(`groupRole.${m.role}`), [
      {
        text: t(m.role === 'admin' ? 'groups.demote' : 'groups.promote'),
        onPress: () =>
          void run(async () => {
            await ask(
              api.PATCH('/v1/groups/{id}/members/{userId}', {
                ...member(m.userId),
                body: { role: m.role === 'admin' ? 'member' : 'admin' },
              }),
            );
            await reload();
          }),
      },
      {
        text: t('groups.remove'),
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await ask(api.DELETE('/v1/groups/{id}/members/{userId}', member(m.userId)));
            await reload();
          }),
      },
      { text: t('common.cancel'), style: 'cancel' },
    ]);

  return (
    <>
      <Problem error={error} />
      {manager && code ? (
        <Section title={t('groups.invitePlayers')}>
          <Text style={styles.muted}>{t('groups.inviteLinkHint')}</Text>
          <Button
            icon="share"
            title={t('common.share')}
            onPress={() => sharePage(group.name, `/invite/${code}`)}
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              style={{ flex: 1 }}
              variant="quiet"
              title={t('connections.title')}
              onPress={() => router.push(`/groups/${group.id}/invite`)}
            />
            <Button
              style={{ flex: 1 }}
              variant="quiet"
              title={t('groups.rotate')}
              busy={busy}
              onPress={() =>
                Alert.alert(t('groups.rotate'), t('groups.rotateHint'), [
                  { text: t('common.cancel'), style: 'cancel' },
                  {
                    text: t('groups.rotate'),
                    onPress: () =>
                      void run(async () => {
                        await ask(
                          api.POST('/v1/groups/{id}/invite-code', {
                            params: { path: { id: group.id } },
                          }),
                        );
                        await reload();
                      }),
                  },
                ])
              }
            />
          </View>
        </Section>
      ) : null}
      <Rows>
        {members.map((m) => (
          <PlayerRow
            key={m.userId}
            player={m}
            note={m.role === 'member' ? undefined : t(`groupRole.${m.role}`)}
            buttons={
              manager && m.role !== 'owner' && m.userId !== user?.id ? (
                <HeaderButton
                  icon="settings"
                  label={`${t('common.edit')}: ${m.displayName}`}
                  onPress={() => manage(m)}
                />
              ) : undefined
            }
            onPress={() => router.push(`/players/${m.userId}`)}
          />
        ))}
      </Rows>
      {group.myRole && group.myRole !== 'owner' ? (
        <Button variant="danger" title={t('groups.leave')} busy={busy} onPress={leave} />
      ) : null}
    </>
  );
}
