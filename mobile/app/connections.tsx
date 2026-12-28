import { router } from 'expo-router';
import { useCallback } from 'react';
import { Alert, View } from 'react-native';
import type { Connection } from '#lib/api/types.js';
import { api, ask } from '@/api';
import { PlayerRow } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useLoad } from '@/state/use-load';
import {
  HeaderButton,
  LoadFailed,
  Loading,
  Message,
  Page,
  Problem,
  Refresh,
  Rows,
  useUi,
} from '@/ui';

export default function Connections() {
  const { t } = useApp();
  const { styles } = useUi();
  const load = useCallback(() => ask(api.GET('/v1/connections')), []);
  const { data, error, refreshing, refresh, reload } = useLoad(load);
  const action = useAction();
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const act = (c: Connection, accept: boolean) =>
    void action.run(async () => {
      const path = { params: { path: { id: c.id } } };
      if (accept) await ask(api.POST('/v1/connections/{id}/accept', path));
      else await ask(api.DELETE('/v1/connections/{id}', path));
      await reload();
    });
  const end = (c: Connection, label: string) =>
    Alert.alert(label, c.player.displayName, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: label, style: 'destructive', onPress: () => act(c, false) },
    ]);

  const row = (c: Connection) => {
    const waiting = c.status === 'pending' && !c.outgoing;
    const label = waiting
      ? t('connections.decline')
      : c.status === 'pending'
        ? t('connections.withdraw')
        : t('connections.remove');
    return (
      <PlayerRow
        key={c.id}
        player={c.player}
        onPress={() => router.push(`/players/${c.player.id}`)}
        buttons={
          <View style={styles.row}>
            {waiting ? (
              <HeaderButton
                icon="check"
                label={`${t('connections.accept')}: ${c.player.displayName}`}
                onPress={() => act(c, true)}
              />
            ) : null}
            <HeaderButton
              icon="close"
              label={`${label}: ${c.player.displayName}`}
              onPress={() => end(c, label)}
            />
          </View>
        }
      />
    );
  };

  const groups = [
    [t('connections.incoming'), data.filter((c) => c.status === 'pending' && !c.outgoing)],
    [t('connections.accepted'), data.filter((c) => c.status === 'accepted')],
    [t('connections.outgoing'), data.filter((c) => c.status === 'pending' && c.outgoing)],
  ] as const;

  return (
    <Page refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}>
      <Problem error={action.error} />
      {data.length ? (
        groups.map(([title, list]) =>
          list.length ? (
            <Rows key={title} title={title}>
              {list.map(row)}
            </Rows>
          ) : null,
        )
      ) : (
        <Message
          icon="people"
          title={t('connections.empty')}
          text={t('connections.emptyText')}
          action={{ title: t('players.title'), onPress: () => router.push('/players') }}
        />
      )}
    </Page>
  );
}
