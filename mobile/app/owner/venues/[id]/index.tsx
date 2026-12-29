import { type Href, Stack, router, useLocalSearchParams } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { money } from '#lib/format.js';
import { api, ask } from '@/api';
import { VenueTag } from '@/parts/my-venue';
import { VenueSteps } from '@/parts/venue-steps';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useVenue } from '@/state/use-venue';
import {
  Button,
  LoadFailed,
  Loading,
  Notice,
  Page,
  Problem,
  Refresh,
  Row,
  Rows,
  Section,
  useUi,
} from '@/ui';

/** One of the owner's venues: what is left to do, or everything about it. */
export default function MyVenue() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale } = useApp();
  const { styles } = useUi();
  const { data: venue, error, refreshing, refresh, reload } = useVenue(id);
  const publishing = useAction();
  if (!venue) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const draft = venue.status === 'draft';
  const open = (page: 'details' | 'hours' | 'photos' | 'closures') => () =>
    router.push({ pathname: `/owner/venues/[id]/${page}`, params: { id } } as Href);
  const openPitch = (pitch: string) => () =>
    router.push({ pathname: '/owner/venues/[id]/pitches/[pitch]', params: { id, pitch } });
  const publish = (status: 'draft' | 'published') =>
    void publishing.run(async () => {
      await ask(api.PATCH('/v1/venues/{id}', { params: { path: { id } }, body: { status } }));
      await reload();
    });
  const confirmUnpublish = () =>
    Alert.alert(t('owner.venue.unpublish'), venue.name, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('owner.venue.unpublish'), style: 'destructive', onPress: () => publish('draft') },
    ]);

  return (
    <Page refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}>
      <Stack.Screen options={{ title: venue.name }} />
      <Section>
        <View style={{ flexDirection: 'row' }}>
          <VenueTag status={venue.status} />
        </View>
        <Text accessibilityRole="header" style={styles.h1}>
          {venue.name}
        </Text>
        <Text style={styles.muted}>{venue.address}</Text>
      </Section>
      {venue.status === 'suspended' ? (
        <Notice tone="danger" icon="alert" text={t('owner.venue.suspendedNotice')} />
      ) : null}
      <Problem error={publishing.error} />
      {draft ? (
        <VenueSteps
          venue={venue}
          publish={{ busy: publishing.busy, onPress: () => publish('published') }}
        />
      ) : null}
      {draft && venue.pitches.length === 0 ? null : (
        <Rows title={t('owner.tab.pitches')}>
          {venue.pitches.map((pitch) => (
            <Row
              key={pitch.id}
              icon="pitch"
              title={pitch.name}
              note={[
                pitch.format,
                t(`surface.${pitch.surface}`),
                `${money(pitch.pricePerHourCents, locale)}/${t('common.hour')}`,
              ].join(' · ')}
              value={pitch.active ? undefined : t('owner.pitch.inactive')}
              onPress={openPitch(pitch.id)}
            />
          ))}
          <Row icon="add" title={t('owner.pitch.add')} onPress={openPitch('new')} />
        </Rows>
      )}
      {draft ? null : (
        <Rows>
          <Row icon="edit" title={t('owner.tab.details')} onPress={open('details')} />
          <Row icon="clock" title={t('owner.tab.hours')} onPress={open('hours')} />
          <Row
            icon="photo"
            title={t('owner.tab.photos')}
            value={String(venue.photos.length)}
            onPress={open('photos')}
          />
          <Row icon="door" title={t('owner.tab.closures')} onPress={open('closures')} />
          {venue.status === 'published' ? (
            <Row
              icon="venue"
              title={t('owner.venue.viewPublic')}
              onPress={() => router.push({ pathname: '/venues/[id]', params: { id } })}
            />
          ) : null}
        </Rows>
      )}
      {venue.status === 'published' ? (
        <Button
          variant="danger"
          title={t('owner.venue.unpublish')}
          busy={publishing.busy}
          onPress={confirmUnpublish}
        />
      ) : null}
    </Page>
  );
}
