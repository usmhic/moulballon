import { Stack, router } from 'expo-router';
import { api, ask } from '@/api';
import { MyVenueCard } from '@/parts/my-venue';
import { useApp } from '@/state/app-state';
import { useLoad } from '@/state/use-load';
import { CardList, HeaderButton, LoadFailed, Loading, Message, Refresh } from '@/ui';

const loadVenues = () => ask(api.GET('/v1/owner/venues'));

export default function MyVenues() {
  const { t } = useApp();
  const { data, error, refreshing, refresh, reload } = useLoad(loadVenues);
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  const add = () => router.push('/owner/venues/new');
  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => <HeaderButton icon="add" label={t('owner.addVenue')} onPress={add} />,
        }}
      />
      <CardList
        data={data}
        refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
        ListEmptyComponent={
          <Message
            icon="pitch"
            title={t('owner.noVenues')}
            text={t('owner.noVenuesText')}
            action={{ title: t('owner.addVenue'), onPress: add }}
          />
        }
        renderItem={(venue) => <MyVenueCard venue={venue} />}
      />
    </>
  );
}
