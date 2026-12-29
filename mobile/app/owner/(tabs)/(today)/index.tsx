import { router } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';
import { money } from '#lib/format.js';
import { api, ask } from '@/api';
import { BookingCard } from '@/parts/cards';
import { VenueSteps } from '@/parts/venue-steps';
import { useApp } from '@/state/app-state';
import { useLoad } from '@/state/use-load';
import { Button, LoadFailed, Loading, Message, Page, Refresh, Section, Stats, useUi } from '@/ui';

async function loadToday() {
  const [summary, venues, bookings] = await Promise.all([
    ask(api.GET('/v1/owner/summary')),
    ask(api.GET('/v1/owner/venues')),
    ask(
      api.GET('/v1/owner/bookings', {
        params: { query: { from: new Date().toISOString(), limit: 20 } },
      }),
    ),
  ]);
  // Until a first venue is online, the page shows the way there.
  const online = venues.some((venue) => venue.status !== 'draft');
  const draft = online ? undefined : venues[0];
  return {
    summary,
    online,
    draft: draft
      ? await ask(api.GET('/v1/venues/{id}', { params: { path: { id: draft.id } } }))
      : null,
    next: bookings.items
      .filter((b) => b.status === 'confirmed' || b.status === 'pending_payment')
      .slice(0, 5),
  };
}

/** Who comes next and how the month goes, or the first steps. */
export default function Today() {
  const { t, locale, user } = useApp();
  const { styles } = useUi();
  const { data, error, refreshing, refresh, reload } = useLoad(useCallback(loadToday, []));
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  const { summary, online, draft, next } = data;
  const name = user?.displayName.split(' ')[0] ?? '';

  return (
    <Page refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}>
      <View>
        <Text accessibilityRole="header" style={styles.h1}>
          {t(online ? 'me.hello' : 'owner.welcome', { name })}
        </Text>
        {online ? null : <Text style={styles.muted}>{t('owner.welcomeText')}</Text>}
      </View>
      {online ? (
        <>
          <Section>
            <Stats
              items={[
                { value: summary.upcomingBookings, label: t('owner.stat.upcoming') },
                { value: summary.bookingsThisMonth, label: t('owner.stat.month') },
              ]}
            />
            <Stats
              items={[
                {
                  value: money(summary.revenueThisMonthCents, locale),
                  label: t('owner.stat.revenue'),
                },
                { value: summary.pitches, label: t('owner.stat.pitches') },
              ]}
            />
          </Section>
          <Text accessibilityRole="header" style={styles.h2}>
            {t('owner.nextBookings')}
          </Text>
          {next.length ? (
            next.map((booking) => <BookingCard key={booking.id} booking={booking} asOwner />)
          ) : (
            <Message icon="calendar" title={t('owner.noBookings')} />
          )}
          {next.length ? (
            <Button
              variant="quiet"
              title={t('common.seeAll')}
              onPress={() => router.navigate('/owner/bookings')}
            />
          ) : null}
        </>
      ) : (
        <VenueSteps venue={draft} />
      )}
    </Page>
  );
}
