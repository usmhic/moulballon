import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import type { Format } from '#lib/api/types.js';
import { api, ask } from '@/api';
import type { Position } from '@/device/place';
import { VenueCard } from '@/parts/cards';
import { NearMe } from '@/parts/near-me';
import { useApp } from '@/state/app-state';
import { useOptions } from '@/state/options';
import { usePages } from '@/state/use-load';
import { CardList, ListEnd, LoadFailed, MenuChip, Message, Refresh, Strip, useUi } from '@/ui';

export default function Venues() {
  const { t, user } = useApp();
  const { colors } = useUi();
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
        <CardList
          keyboardDismissMode="on-drag"
          data={items ?? []}
          refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
          onEndReached={more}
          ListHeaderComponent={
            <Strip>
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
            </Strip>
          }
          ListEmptyComponent={
            items ? (
              <Message icon="pitch" title={t('venues.empty')} text={t('venues.emptyText')} />
            ) : (
              <ListEnd loading />
            )
          }
          ListFooterComponent={<ListEnd loading={items !== null && hasMore} />}
          renderItem={(item) => <VenueCard venue={item} />}
        />
      )}
    </>
  );
}
