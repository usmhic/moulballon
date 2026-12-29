import { type Href, router } from 'expo-router';
import { Text, View } from 'react-native';
import type { VenueDetail } from '#lib/api/types.js';
import {
  type VenueStep,
  nextVenueStep,
  publishable,
  venueProgress,
  venueSteps,
} from '#lib/venue-steps.js';
import { useApp } from '@/state/app-state';
import { Button, Icon, Section, Touch, useUi } from '@/ui';

/** Where a step is done. Publishing is a button of the venue's own page. */
function pageOf(step: VenueStep, venue: VenueDetail | null): Href {
  if (!venue) return '/owner/venues/new';
  const params = { id: venue.id };
  switch (step) {
    case 'details':
      return { pathname: '/owner/venues/[id]/details', params };
    case 'pitches':
      return {
        pathname: '/owner/venues/[id]/pitches/[pitch]',
        params: { ...params, pitch: venue.pitches[0]?.id ?? 'new' },
      };
    case 'hours':
      return { pathname: '/owner/venues/[id]/hours', params };
    case 'photos':
      return { pathname: '/owner/venues/[id]/photos', params };
    case 'publish':
      return { pathname: '/owner/venues/[id]', params };
  }
}

/** The way from an empty venue to one that players can book, with what is done and what is next. */
export function VenueSteps({
  venue,
  publish,
}: {
  venue: VenueDetail | null;
  /** On the venue's own page: puts it online. */
  publish?: { busy: boolean; onPress: () => void };
}) {
  const { t } = useApp();
  const { colors, styles, brand } = useUi();
  const done = venueProgress(venue);
  const next = nextVenueStep(venue);
  const ready = venue !== null && publishable(venue);
  return (
    <Section title={t('owner.firstSteps')}>
      {venueSteps.map((step, i) => {
        // Before the venue exists there is only one way in, and publishing is the button below.
        const open = step !== 'publish' && (venue !== null || step === 'details');
        const disc = done[step] ? colors.pitchFill : step === next ? brand.bib : colors.soft;
        return (
          <Touch
            key={step}
            accessibilityRole={open ? 'button' : 'text'}
            accessibilityState={{ checked: done[step] }}
            onPress={open ? () => router.push(pageOf(step, venue)) : undefined}
            style={[styles.row, { gap: 14, minHeight: 48 }]}
          >
            <View
              style={[
                styles.center,
                { width: 30, height: 30, borderRadius: 15, backgroundColor: disc },
              ]}
            >
              {done[step] ? (
                <Icon name="check" size={16} color={brand.white} />
              ) : (
                <Text
                  style={{ fontWeight: '700', color: step === next ? brand.night : colors.muted }}
                >
                  {i + 1}
                </Text>
              )}
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[styles.h3, done[step] && { color: colors.muted }]}>
                {t(`owner.steps.${step}`)}
              </Text>
              {done[step] ? null : (
                <Text style={styles.muted}>{t(`owner.steps.${step}.text`)}</Text>
              )}
            </View>
            {open ? <Icon name="next" size={15} color={colors.muted} /> : null}
          </Touch>
        );
      })}
      {publish && ready ? (
        <Button title={t('owner.venue.publish')} busy={publish.busy} onPress={publish.onPress} />
      ) : next ? (
        <Button
          title={
            venue
              ? t('owner.continueWith', { step: t(`owner.steps.${next}`) })
              : t('owner.addVenue')
          }
          onPress={() => router.push(pageOf(next, venue))}
        />
      ) : null}
    </Section>
  );
}
