import { Text, View } from 'react-native';
import type { Venue } from '#lib/api/types.js';
import { useApp } from '@/state/app-state';
import { CardLink, Tag, useUi } from '@/ui';
import { PitchPicture } from './cards';

const TONES = { draft: 'warning', published: 'pitch', suspended: 'danger' } as const;

export function VenueTag({ status }: { status: Venue['status'] }) {
  const { t } = useApp();
  return <Tag text={t(`venueStatus.${status}`)} tone={TONES[status]} />;
}

/** One of an owner's venues, which opens where it is looked after. */
export function MyVenueCard({ venue }: { venue: Venue }) {
  const { styles } = useUi();
  return (
    <CardLink
      href={{ pathname: '/owner/venues/[id]', params: { id: venue.id } }}
      style={{ flexDirection: 'row' }}
    >
      <PitchPicture url={venue.coverPhotoUrl} style={{ width: 96, minHeight: 96 }} />
      <View style={{ flex: 1, padding: 14, gap: 4 }}>
        <Text style={styles.h3}>{venue.name}</Text>
        <Text style={styles.muted}>{venue.address}</Text>
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <VenueTag status={venue.status} />
        </View>
      </View>
    </CardLink>
  );
}
