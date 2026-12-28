import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { VenueDetail } from '#lib/api/types.js';
import { useApp } from '@/state/app-state';
import { PitchPicture } from './cards';

/** A venue's photos, one at a time, as wide as the card they are in. */
export function Photos({ photos }: { photos: VenueDetail['photos'] }) {
  const { t } = useApp();
  const [width, setWidth] = useState(0);
  if (photos.length < 2)
    return <PitchPicture url={photos[0]?.url} style={{ height: photos.length ? 200 : 120 }} />;
  return (
    <ScrollView
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {photos.map((photo, i) => (
        <View key={photo.id} accessible accessibilityLabel={t('venue.photo', { n: i + 1 })}>
          <PitchPicture url={photo.url} style={{ width, height: 200 }} />
        </View>
      ))}
    </ScrollView>
  );
}
