import { router } from 'expo-router';
import { useState } from 'react';
import { api, ask } from '@/api';
import { newVenue } from '@/domain/venue-draft';
import { VenueForm } from '@/parts/venue-form';
import { useApp } from '@/state/app-state';

export default function NewVenue() {
  const { t, user } = useApp();
  const [start] = useState(() => newVenue(user?.cityId));
  return (
    <VenueForm
      start={start}
      action={t('owner.venue.createContinue')}
      submit={async (body) => {
        const { id } = await ask(api.POST('/v1/venues', { body }));
        // Its page shows what is next.
        router.replace({ pathname: '/owner/venues/[id]', params: { id } });
      }}
    />
  );
}
