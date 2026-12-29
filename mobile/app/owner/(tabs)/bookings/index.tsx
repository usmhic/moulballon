import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { bookingStatuses } from '#lib/bookings.js';
import { api, ask } from '@/api';
import { BookingCard } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { useLoad, usePages } from '@/state/use-load';
import { CardList, ListEnd, LoadFailed, MenuChip, Message, Refresh, Segments, Strip } from '@/ui';

const loadVenues = () => ask(api.GET('/v1/owner/venues'));

/** Who booked at any of the owner's venues. */
export default function OwnerBookings() {
  const { t } = useApp();
  const [past, setPast] = useState(false);
  const [venueId, setVenueId] = useState('all');
  const [status, setStatus] = useState<(typeof bookingStatuses)[number] | 'any'>('any');
  const { data: venues } = useLoad(loadVenues);
  const load = useCallback(
    (offset: number) =>
      ask(
        api.GET('/v1/owner/bookings', {
          params: {
            query: {
              [past ? 'to' : 'from']: new Date().toISOString(),
              venueId: venueId === 'all' ? undefined : venueId,
              status: status === 'any' ? undefined : status,
              limit: 20,
              offset,
            },
          },
        }),
      ),
    [past, venueId, status],
  );
  const { items, error, refreshing, refresh, reload, more, hasMore } = usePages(load);
  if (error && !items) return <LoadFailed error={error} onRetry={reload} />;
  return (
    <CardList
      data={items ?? []}
      refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
      onEndReached={more}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <Segments
            options={[
              { value: 'upcoming', label: t('common.upcoming') },
              { value: 'past', label: t('common.past') },
            ]}
            value={past ? 'past' : 'upcoming'}
            onChange={(value) => setPast(value === 'past')}
          />
          <Strip>
            {venues && venues.length > 1 ? (
              <MenuChip
                label={t('owner.venues')}
                options={[
                  { value: 'all', label: t('owner.allVenues') },
                  ...venues.map((venue) => ({ value: venue.id, label: venue.name })),
                ]}
                value={venueId}
                onChange={setVenueId}
              />
            ) : null}
            <MenuChip
              label={t('owner.status')}
              options={[
                { value: 'any', label: t('owner.anyStatus') },
                ...bookingStatuses.map((value) => ({ value, label: t(`bookingStatus.${value}`) })),
              ]}
              value={status}
              onChange={setStatus}
            />
          </Strip>
        </View>
      }
      ListEmptyComponent={
        items ? <Message icon="calendar" title={t('owner.noBookings')} /> : <ListEnd loading />
      }
      ListFooterComponent={<ListEnd loading={items !== null && hasMore} />}
      renderItem={(item) => <BookingCard booking={item} asOwner />}
    />
  );
}
