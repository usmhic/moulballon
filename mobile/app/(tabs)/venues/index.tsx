import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, ScrollView } from 'react-native';
import type { Format } from '#lib/api/types.js';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { VenueCard } from '@/cards';
import { MenuChip } from '@/menu';
import { NearMe } from '@/near-me';
import { useOptions } from '@/options';
import type { Position } from '@/place';
import { ListEnd, LoadFailed, Message, Refresh } from '@/ui';
import { useUi } from '@/ui-theme';
import { usePages } from '@/use-load';

export default function Venues() {
  const { t, user } = useApp();
  const { colors, styles } = useUi();
  const options = useOptions();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [chosenCity, setCity] = useState<string>();
  const [format, setFormat] = useState<Format | 'any'>('any');
  const [position, setPosition] = useState<Position | null>(null);
  const city = chosenCity ?? user?.cityId ?? 'all';

  // Search while typing, once the fingers pause.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const load = useCallback(
    (offset: number) =>
      ask(
        api.GET('/v1/venues', {
          params: {
            query: {
              ...(position
                ? { ...position, radiusKm: 25 }
                : { cityId: city === 'all' ? undefined : city }),
              format: format === 'any' ? undefined : format,
              q: query || undefined,
              limit: 20,
              offset,
            },
          },
        }),
      ),
    [city, format, position, query],
  );
  const { items, error, refreshing, refresh, reload, more, hasMore } = usePages(load);

  return (
    <>
      <Stack.SearchBar
        placeholder={t('venues.searchPlaceholder')}
        cancelButtonText={t('common.cancel')}
        hideWhenScrolling={false}
        autoCapitalize="none"
        tintColor={colors.pitch}
        textColor={colors.ink}
        hintTextColor={colors.muted}
        headerIconColor={colors.pitch}
        onChangeText={(e) => setText(e.nativeEvent.text)}
        onCancelButtonPress={() => setText('')}
        onClose={() => setText('')}
      />
      {error && !items ? (
        <LoadFailed error={error} onRetry={reload} />
      ) : (
        <FlatList
          style={styles.screen}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="on-drag"
          data={items ?? []}
          keyExtractor={(venue) => venue.id}
          contentContainerStyle={styles.page}
          refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
          onEndReached={more}
          ListHeaderComponent={
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
              style={{ marginHorizontal: -16, flexGrow: 0 }}
            >
              <NearMe position={position} onChange={setPosition} />
              {position ? null : (
                <MenuChip
                  label={t('auth.city')}
                  options={[{ value: 'all', label: t('common.allCities') }, ...options.cities]}
                  value={city}
                  onChange={setCity}
                />
              )}
              <MenuChip
                label={t('game.format')}
                options={[{ value: 'any', label: t('games.filter.anyFormat') }, ...options.formats]}
                value={format}
                onChange={setFormat}
              />
            </ScrollView>
          }
          ListEmptyComponent={
            items ? (
              <Message icon="pitch" title={t('venues.empty')} text={t('venues.emptyText')} />
            ) : (
              <ListEnd loading />
            )
          }
          ListFooterComponent={<ListEnd loading={items !== null && hasMore} />}
          renderItem={({ item }) => <VenueCard venue={item} />}
        />
      )}
    </>
  );
}
