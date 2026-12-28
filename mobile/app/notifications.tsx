import { type Href, Stack, router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { Notification } from '#lib/api/types.js';
import { dateTime } from '#lib/format.js';
import { notificationHref, notificationParams } from '#lib/notifications.js';
import { api, ask } from '@/api';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { usePages } from '@/state/use-load';
import {
  HeaderButton,
  Icon,
  type IconName,
  ListEnd,
  LoadFailed,
  Message,
  Refresh,
  Touch,
  useLayout,
  useUi,
} from '@/ui';

const icon = (kind: string): IconName =>
  kind.startsWith('booking')
    ? 'calendar'
    : kind.startsWith('group')
      ? 'group'
      : kind.startsWith('connection')
        ? 'people'
        : kind.startsWith('endorsement')
          ? 'thumb'
          : 'ball';

export default function Notifications() {
  const { t, locale, user, refreshUnread } = useApp();
  const { colors, styles, brand } = useUi();
  const { page } = useLayout();
  const load = useCallback(
    (offset: number) =>
      ask(api.GET('/v1/notifications', { params: { query: { limit: 30, offset } } })),
    [],
  );
  const { items, error, refreshing, refresh, reload, more, hasMore } = usePages(load);
  const action = useAction();
  if (error && !items) return <LoadFailed error={error} onRetry={reload} />;

  const read = async (ids?: string[]) => {
    await ask(api.POST('/v1/notifications/read', { body: { ids } }));
    await refreshUnread();
  };
  const message = (n: Notification) => {
    const params = notificationParams(n);
    if (typeof n.data.startsAt === 'string') params.when = dateTime(n.data.startsAt, locale);
    if (params.skill) params.skill = t(`endorse.${params.skill}`);
    return t(`notification.${n.kind}`, params);
  };
  const open = (n: Notification) => {
    // Opening it matters more than marking it: that can fail quietly.
    if (!n.readAt) void read([n.id]).catch(() => undefined);
    router.push(notificationHref(n, user?.id) as Href);
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: items?.some((n) => !n.readAt)
            ? () => (
                <HeaderButton
                  icon="check"
                  label={t('notifications.readAll')}
                  onPress={() =>
                    void action.run(async () => {
                      await read();
                      await reload();
                    })
                  }
                />
              )
            : undefined,
        }}
      />
      <FlatList
        style={styles.screen}
        contentInsetAdjustmentBehavior="automatic"
        data={items ?? []}
        keyExtractor={(n) => n.id}
        contentContainerStyle={[
          styles.page,
          page,
          { gap: 0, paddingVertical: 0, paddingHorizontal: 0 },
        ]}
        refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
        onEndReached={more}
        ItemSeparatorComponent={() => (
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />
        )}
        ListEmptyComponent={
          items ? <Message icon="bell" title={t('notifications.empty')} /> : <ListEnd loading />
        }
        ListFooterComponent={<ListEnd loading={items !== null && hasMore} />}
        renderItem={({ item: n }) => (
          <Touch
            onPress={() => open(n)}
            style={{
              flexDirection: 'row',
              gap: 14,
              paddingVertical: 16,
              paddingHorizontal: page.paddingHorizontal,
              backgroundColor: n.readAt ? colors.ground : colors.surface,
            }}
          >
            <Icon name={icon(n.kind)} size={22} color={colors.pitch} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.body, !n.readAt && { fontWeight: '600' }]}>{message(n)}</Text>
              <Text style={styles.muted}>{dateTime(n.createdAt, locale)}</Text>
            </View>
            {n.readAt ? null : (
              <View
                accessibilityLabel={t('notifications.unread')}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  marginTop: 7,
                  backgroundColor: brand.bib,
                }}
              />
            )}
          </Touch>
        )}
      />
    </>
  );
}
