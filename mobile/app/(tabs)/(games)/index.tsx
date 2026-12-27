import { Stack, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import type { Format, SkillLevel } from '#lib/api/types.js';
import { addDays, casablancaToUtc, localDate } from '#lib/format.js';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { GameCard } from '@/cards';
import { MenuChip } from '@/menu';
import { NearMe } from '@/near-me';
import { useOptions } from '@/options';
import type { Position } from '@/place';
import { Chips, HeaderButton, ListEnd, LoadFailed, Message, Refresh } from '@/ui';
import { useUi } from '@/ui-theme';
import { usePages } from '@/use-load';

const DAYS = ['any', 'today', 'tomorrow', 'week'] as const;
type Day = (typeof DAYS)[number];

/** The first and the last instant of the chosen days, in Morocco. */
function between(day: Day): { from?: string; to?: string } {
  if (day === 'any') return {};
  const today = localDate();
  const first = day === 'tomorrow' ? addDays(today, 1) : today;
  const end = addDays(today, day === 'today' ? 1 : day === 'tomorrow' ? 2 : 7);
  return { from: casablancaToUtc(`${first}T00:00`), to: casablancaToUtc(`${end}T00:00`) };
}

export default function Games() {
  const { t, user, unread, withAccount } = useApp();
  const { styles } = useUi();
  const options = useOptions();
  const [day, setDay] = useState<Day>('any');
  // Until they choose, players see their own city.
  const [chosenCity, setCity] = useState<string>();
  const [format, setFormat] = useState<Format | 'any'>('any');
  const [level, setLevel] = useState<SkillLevel | 'any'>('any');
  const [hideFull, setHideFull] = useState<'all' | 'open'>('all');
  const [position, setPosition] = useState<Position | null>(null);
  const city = chosenCity ?? user?.cityId ?? 'all';

  const load = useCallback(
    (offset: number) =>
      ask(
        api.GET('/v1/games', {
          params: {
            query: {
              ...between(day),
              ...(position
                ? { ...position, radiusKm: 25 }
                : { cityId: city === 'all' ? undefined : city }),
              format: format === 'any' ? undefined : format,
              skillLevel: level === 'any' ? undefined : level,
              hideFull: hideFull === 'open' || undefined,
              limit: 20,
              offset,
            },
          },
        }),
      ),
    [day, city, format, level, hideFull, position],
  );
  const { items, error, refreshing, refresh, reload, more, hasMore } = usePages(load);

  const organise = () => {
    if (withAccount()) router.push('/games/new');
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.row}>
              {user ? (
                <HeaderButton
                  icon="bell"
                  label={t('notifications.title')}
                  badge={unread}
                  onPress={() => router.push('/notifications')}
                />
              ) : null}
              <HeaderButton icon="add" label={t('games.new')} onPress={organise} />
            </View>
          ),
        }}
      />
      {error && !items ? (
        <LoadFailed error={error} onRetry={reload} />
      ) : (
        <FlatList
          style={styles.screen}
          contentInsetAdjustmentBehavior="automatic"
          data={items ?? []}
          keyExtractor={(game) => game.id}
          contentContainerStyle={styles.page}
          refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
          onEndReached={more}
          ListHeaderComponent={
            <View style={{ gap: 10 }}>
              <Chips
                options={DAYS}
                value={day}
                label={(value) =>
                  value === 'any'
                    ? t('games.filter.anyDay')
                    : value === 'week'
                      ? t('games.filter.week')
                      : t(`common.${value}`)
                }
                onChange={setDay}
              />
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
                  options={[
                    { value: 'any', label: t('games.filter.anyFormat') },
                    ...options.formats,
                  ]}
                  value={format}
                  onChange={setFormat}
                />
                <MenuChip
                  label={t('game.level')}
                  options={[{ value: 'any', label: t('games.filter.anyLevel') }, ...options.levels]}
                  value={level}
                  onChange={setLevel}
                />
                <MenuChip
                  label={t('games.filter.more')}
                  options={[
                    { value: 'all', label: t('common.all') },
                    { value: 'open', label: t('games.filter.hideFull') },
                  ]}
                  value={hideFull}
                  onChange={setHideFull}
                />
              </ScrollView>
            </View>
          }
          ListEmptyComponent={
            items ? (
              <Message
                icon="ball"
                title={t('games.empty')}
                text={t('games.emptyText')}
                action={{ title: t('games.new'), onPress: organise }}
              />
            ) : (
              <ListEnd loading />
            )
          }
          ListFooterComponent={<ListEnd loading={items !== null && hasMore} />}
          renderItem={({ item }) => <GameCard game={item} />}
        />
      )}
    </>
  );
}
