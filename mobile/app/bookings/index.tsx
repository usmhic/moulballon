import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList } from 'react-native';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { BookingCard } from '@/cards';
import { ListEnd, LoadFailed, Message, Refresh } from '@/ui';
import { useUi } from '@/ui-theme';
import { usePages } from '@/use-load';

export default function Bookings() {
  const { t } = useApp();
  const { colors, styles, isDark } = useUi();
  const [past, setPast] = useState(false);
  const load = useCallback(
    (offset: number) =>
      ask(api.GET('/v1/me/bookings', { params: { query: { past, limit: 20, offset } } })),
    [past],
  );
  const { items, error, refreshing, refresh, reload, more, hasMore } = usePages(load);
  if (error && !items) return <LoadFailed error={error} onRetry={reload} />;
  return (
    <FlatList
      style={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      data={items ?? []}
      keyExtractor={(b) => b.id}
      contentContainerStyle={styles.page}
      refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
      onEndReached={more}
      ListHeaderComponent={
        <SegmentedControl
          values={[t('common.upcoming'), t('common.past')]}
          selectedIndex={past ? 1 : 0}
          appearance={isDark ? 'dark' : 'light'}
          tintColor={process.env.EXPO_OS === 'android' ? colors.pitchFill : undefined}
          onChange={(e) => setPast(e.nativeEvent.selectedSegmentIndex === 1)}
        />
      }
      ListEmptyComponent={
        !items ? (
          <ListEnd loading />
        ) : past ? (
          <Message icon="calendar" title={t('bookings.emptyPast')} />
        ) : (
          <Message
            icon="calendar"
            title={t('bookings.empty')}
            text={t('bookings.emptyText')}
            action={{ title: t('bookings.findVenue'), onPress: () => router.navigate('/venues') }}
          />
        )
      }
      ListFooterComponent={<ListEnd loading={items !== null && hasMore} />}
      renderItem={({ item }) => <BookingCard booking={item} />}
    />
  );
}
