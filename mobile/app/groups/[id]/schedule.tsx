import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import type { Format } from '#lib/api/types.js';
import { DEFAULT_CITY_ID, cityCentre } from '#lib/cities.js';
import { weekdayName } from '#lib/format.js';
import { api, ask, fieldError } from '@/api';
import { useApp } from '@/app-state';
import { type GameSkillLevel, playersFor } from '@/game-draft';
import { Select } from '@/menu';
import { MINUTES, useOptions } from '@/options';
import { Stepper } from '@/stepper';
import { Button, Field, FormPage, LoadFailed, Loading, Problem, Section } from '@/ui';
import { useUi } from '@/ui-theme';
import { useAction } from '@/use-action';
import { useLoad } from '@/use-load';
import { WhenField } from '@/when-field';

const SOURCES = ['venue', 'free'] as const;

export default function NewSchedule() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale, user, cities } = useApp();
  const { styles } = useUi();
  const options = useOptions();
  const cityId = user?.cityId ?? undefined;
  const load = useCallback(
    () => ask(api.GET('/v1/venues', { params: { query: { cityId, limit: 100 } } })),
    [cityId],
  );
  const { data: venues, error: loadError, reload } = useLoad(load);
  const [title, setTitle] = useState('');
  const [weekday, setWeekday] = useState(4);
  // Only the time counts; the pickers want a whole date.
  const [at, setAt] = useState('2026-01-01T20:00');
  const [minutes, setMinutes] = useState(60);
  const [format, setFormat] = useState<Format>('5v5');
  const [level, setLevel] = useState<GameSkillLevel>('any');
  const [players, setPlayers] = useState<number>();
  const [source, setSource] = useState<(typeof SOURCES)[number]>('venue');
  const [venueId, setVenueId] = useState<string>();
  const [place, setPlace] = useState('');
  const [city, setCity] = useState(cityId ?? DEFAULT_CITY_ID);
  const { busy, error, run } = useAction();
  if (!venues) return loadError ? <LoadFailed error={loadError} onRetry={reload} /> : <Loading />;

  const save = () =>
    void run(async () => {
      await ask(
        api.POST('/v1/groups/{id}/schedules', {
          params: { path: { id } },
          body: {
            title: title.trim(),
            weekday,
            startTime: at.slice(11),
            durationMinutes: minutes,
            format,
            skillLevel: level,
            maxPlayers: players ?? playersFor(format),
            ...(source === 'venue'
              ? { venueId }
              : { cityId: city, locationName: place.trim(), ...cityCentre(cities, city) }),
          },
        }),
      );
      router.back();
    });

  return (
    <FormPage>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.body}>{t('groups.schedulesHint')}</Text>
        <Section>
          <Field
            label={t('game.titleField')}
            placeholder={t('groups.schedulePlaceholder')}
            value={title}
            onChangeText={setTitle}
            maxLength={80}
            error={fieldError(t, error, 'title')}
          />
          <Select
            label={t('groups.weekday')}
            options={[1, 2, 3, 4, 5, 6, 0].map((d) => ({
              value: String(d),
              label: weekdayName(d, locale),
            }))}
            value={String(weekday)}
            onChange={(d) => setWeekday(Number(d))}
          />
          <WhenField
            label={t('game.startsAt')}
            mode="time"
            value={at}
            onChange={setAt}
            error={fieldError(t, error, 'startTime')}
          />
          <Select
            label={t('game.duration')}
            options={MINUTES.map((n) => ({ value: String(n), label: t('common.minutes', { n }) }))}
            value={String(minutes)}
            onChange={(n) => setMinutes(Number(n))}
          />
        </Section>
        <Section title={t('game.new.where')}>
          <Select
            label={t('game.where')}
            options={SOURCES.map((value) => ({ value, label: t(`game.new.source.${value}`) }))}
            value={source}
            onChange={setSource}
          />
          {source === 'venue' ? (
            <Select
              label={t('nav.venues')}
              options={venues.items.map((v) => ({ value: v.id, label: v.name }))}
              value={venueId}
              onChange={setVenueId}
              hint={t('groups.venueHint')}
              error={fieldError(t, error, 'venueId')}
            />
          ) : (
            <>
              <Field
                label={t('game.locationName')}
                placeholder={t('game.locationPlaceholder')}
                value={place}
                onChangeText={setPlace}
                maxLength={120}
                error={fieldError(t, error, 'locationName')}
              />
              <Select
                label={t('auth.city')}
                options={options.cities}
                value={city}
                onChange={setCity}
              />
            </>
          )}
        </Section>
        <Section title={t('game.new.details')}>
          <Select
            label={t('game.format')}
            options={options.formats}
            value={format}
            onChange={(next) => {
              setFormat(next);
              setPlayers(undefined);
            }}
          />
          <Select
            label={t('game.level')}
            options={options.gameLevels}
            value={level}
            onChange={setLevel}
          />
          <Stepper
            label={t('game.maxPlayers')}
            value={players ?? playersFor(format)}
            min={2}
            max={30}
            onChange={setPlayers}
          />
        </Section>
        <Problem error={error} />
        <Button
          title={t('groups.createSchedule')}
          busy={busy}
          disabled={title.trim().length < 3 || (source === 'venue' ? !venueId : !place.trim())}
          onPress={save}
        />
      </ScrollView>
    </FormPage>
  );
}
