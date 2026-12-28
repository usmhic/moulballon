import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { DEFAULT_CITY_ID } from '#lib/cities.js';
import { api, ask } from '@/api';
import { type GameDraft, defaultKickOff } from '@/domain/game-draft';
import { GameForm } from '@/parts/game-form';
import { useApp } from '@/state/app-state';
import { useLoad } from '@/state/use-load';
import { LoadFailed, Loading } from '@/ui';

export default function NewGame() {
  const { user } = useApp();
  // From a booking, a venue or a group, the form starts with it.
  const { booking, venue, group } = useLocalSearchParams<{
    booking?: string;
    venue?: string;
    group?: string;
  }>();
  const cityId = user?.cityId ?? undefined;

  const load = useCallback(async () => {
    const [bookings, groups, venues, chosen] = await Promise.all([
      ask(api.GET('/v1/me/bookings', { params: { query: { limit: 50 } } })),
      ask(api.GET('/v1/me/groups')),
      ask(api.GET('/v1/venues', { params: { query: { cityId, limit: 100 } } })),
      venue ? ask(api.GET('/v1/venues/{id}', { params: { path: { id: venue } } })) : null,
    ]);
    return {
      bookings: bookings.items.filter(
        (b) => b.status === 'confirmed' || b.status === 'pending_payment',
      ),
      groups,
      venues:
        chosen && !venues.items.some((v) => v.id === chosen.id)
          ? [chosen, ...venues.items]
          : venues.items,
    };
  }, [cityId, venue]);
  const { data, error, reload } = useLoad(load);
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const start: GameDraft = {
    source: booking && data.bookings.length ? 'booking' : data.venues.length ? 'venue' : 'free',
    title: '',
    description: '',
    bookingId: data.bookings.find((b) => b.id === booking)?.id ?? data.bookings[0]?.id,
    venueId: venue,
    cityId: cityId ?? DEFAULT_CITY_ID,
    locationName: '',
    startsAt: defaultKickOff(),
    minutes: 60,
    format: '5v5',
    skillLevel: 'any',
    price: '',
    visibility: group ? 'group' : 'public',
    groupId: group ?? data.groups[0]?.id,
  };
  return (
    <GameForm
      start={start}
      {...data}
      submit={async (input) => {
        const game = await ask(api.POST('/v1/games', { body: input }));
        router.replace(`/games/${game.id}`);
      }}
    />
  );
}
