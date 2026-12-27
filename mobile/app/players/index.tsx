import { Stack, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import type { Position, SkillLevel } from '#lib/api/types.js';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { PlayerRow } from '@/cards';
import { MenuChip } from '@/menu';
import { POSITIONS, useOptions } from '@/options';
import { ListEnd, LoadFailed, Message, Refresh } from '@/ui';
import { useUi } from '@/ui-theme';
import { usePages } from '@/use-load';

export default function Players() {
  const { t, user } = useApp();
  const { colors, styles } = useUi();
  const options = useOptions();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(user?.cityId ?? 'all');
  const [position, setPosition] = useState<Position | 'any'>('any');
  const [level, setLevel] = useState<SkillLevel | 'any'>('any');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const load = useCallback(
    (offset: number) =>
      ask(
        api.GET('/v1/players', {
          params: {
            query: {
              q: query || undefined,
              cityId: city === 'all' ? undefined : city,
              position: position === 'any' ? undefined : position,
              skillLevel: level === 'any' ? undefined : level,
              limit: 30,
              offset,
            },
          },
        }),
      ),
    [query, city, position, level],
  );
  const { items, error, refreshing, refresh, reload, more, hasMore } = usePages(load);

  return (
    <>
      <Stack.SearchBar
        placeholder={t('players.searchPlaceholder')}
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
          keyExtractor={(player) => player.id}
          contentContainerStyle={[styles.page, { gap: 0 }]}
          refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
          onEndReached={more}
          ListHeaderComponent={
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 14 }}
              style={{ marginHorizontal: -16, flexGrow: 0 }}
            >
              <MenuChip
                label={t('auth.city')}
                options={[{ value: 'all', label: t('common.allCities') }, ...options.cities]}
                value={city}
                onChange={setCity}
              />
              <MenuChip
                label={t('profile.positions')}
                options={[
                  { value: 'any', label: t('players.anyPosition') },
                  ...POSITIONS.map((value) => ({ value, label: t(`position.${value}`) })),
                ]}
                value={position}
                onChange={setPosition}
              />
              <MenuChip
                label={t('game.level')}
                options={[{ value: 'any', label: t('games.filter.anyLevel') }, ...options.levels]}
                value={level}
                onChange={setLevel}
              />
            </ScrollView>
          }
          ListEmptyComponent={
            items ? <Message icon="people" title={t('players.empty')} /> : <ListEnd loading />
          }
          ListFooterComponent={<ListEnd loading={items !== null && hasMore} />}
          ItemSeparatorComponent={() => (
            <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }} />
          )}
          renderItem={({ item }) => (
            <PlayerRow player={item} onPress={() => router.push(`/players/${item.id}`)} />
          )}
        />
      )}
    </>
  );
}
