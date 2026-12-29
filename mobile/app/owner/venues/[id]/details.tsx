import { router, useLocalSearchParams } from 'expo-router';
import { api, ask } from '@/api';
import { fromVenue } from '@/domain/venue-draft';
import { VenueForm } from '@/parts/venue-form';
import { useApp } from '@/state/app-state';
import { useVenue } from '@/state/use-venue';
import { LoadFailed, Loading } from '@/ui';

export default function VenueDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useApp();
  const { data: venue, error, reload } = useVenue(id);
  if (!venue) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  return (
    <VenueForm
      start={fromVenue(venue)}
      action={t('common.save')}
      submit={async (body) => {
        await ask(api.PATCH('/v1/venues/{id}', { params: { path: { id } }, body }));
        router.back();
      }}
    />
  );
}
