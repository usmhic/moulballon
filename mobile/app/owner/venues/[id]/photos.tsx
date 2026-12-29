import { useLocalSearchParams } from 'expo-router';
import { Alert, Text, View } from 'react-native';
import { api, ask, photoBody } from '@/api';
import { choosePhoto } from '@/device/photo';
import { PitchPicture } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useVenue } from '@/state/use-venue';
import { Button, Icon, LoadFailed, Loading, Page, Problem, Tag, Touch, useUi } from '@/ui';

const MOST = 12;

/** The pictures players see first. Each is sent as soon as it is chosen. */
export default function PhotosPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useApp();
  const { colors, styles } = useUi();
  const { data: venue, error, reload } = useVenue(id);
  const action = useAction();
  if (!venue) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const add = () =>
    void action.run(async () => {
      const photo = await choosePhoto();
      if (!photo) return;
      await ask(
        api.POST('/v1/venues/{id}/photos', { params: { path: { id } }, ...photoBody(photo) }),
      );
      await reload();
    });
  const confirmRemoval = (photoId: string) =>
    Alert.alert(t('common.delete'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () =>
          void action.run(async () => {
            await ask(
              api.DELETE('/v1/venues/{id}/photos/{photoId}', {
                params: { path: { id, photoId } },
              }),
            );
            await reload();
          }),
      },
    ]);

  return (
    <Page>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {venue.photos.map((photo, i) => (
          <View key={photo.id} style={{ flexBasis: '45%', flexGrow: 1, maxWidth: 420 }}>
            <View accessible accessibilityLabel={t('venue.photo', { n: i + 1 })}>
              <PitchPicture url={photo.url} style={{ aspectRatio: 4 / 3, borderRadius: 16 }} />
            </View>
            {i === 0 ? (
              <View style={{ position: 'absolute', top: 8, start: 8 }}>
                <Tag text={t('owner.photos.cover')} />
              </View>
            ) : null}
            <Touch
              accessibilityLabel={`${t('common.delete')}, ${t('venue.photo', { n: i + 1 })}`}
              hitSlop={8}
              disabled={action.busy}
              onPress={() => confirmRemoval(photo.id)}
              style={[
                styles.center,
                {
                  position: 'absolute',
                  top: 8,
                  end: 8,
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Icon name="delete" size={17} color={colors.danger} />
            </Touch>
          </View>
        ))}
      </View>
      <Problem error={action.error} />
      {venue.photos.length < MOST ? (
        <>
          <Button icon="photo" title={t('owner.photos.add')} busy={action.busy} onPress={add} />
          <Text style={styles.muted}>
            {t('owner.photos.hint', { n: MOST - venue.photos.length })}
          </Text>
        </>
      ) : null}
    </Page>
  );
}
