import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { api, ask } from '@/api';
import { BookingCard } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { usePages } from '@/state/use-load';
import { CardList, ListEnd, LoadFailed, Message, Refresh, Segments } from '@/ui';

export default function Bookings() {
  const { t } = useApp();
  const [past, setPast] = useState(false);
  const load = useCallback(
    (offset: number) =>
      ask(api.GET('/v1/me/bookings', { params: { query: { past, limit: 20, offset } } })),
    [past],
  );
  const { items, error, refreshing, refresh, reload, more, hasMore } = usePages(load);
  if (error && !items) return <LoadFailed error={error} onRetry={reload} />;
  return (
    <CardList
      data={items ?? []}
      refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
      onEndReached={more}
      ListHeaderComponent={
        <Segments
          options={[
            { value: 'upcoming', label: t('common.upcoming') },
            { value: 'past', label: t('common.past') },
          ]}
          value={past ? 'past' : 'upcoming'}
          onChange={(value) => setPast(value === 'past')}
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
      renderItem={(item) => <BookingCard booking={item} />}
    />
  );
}
