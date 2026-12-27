import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { Booking, Group, Venue } from '#lib/api/types.js';
import { cityCentre } from '#lib/cities.js';
import { addDays, dateTime, localDate, localInput } from '#lib/format.js';
import { ApiFailure, fieldError } from './api';
import { useApp } from './app-state';
import {
  type GameDraft,
  type GameInput,
  type Source,
  type Visibility,
  playersFor,
  toCents,
  toInput,
} from './game-draft';
import { Select } from './menu';
import { MINUTES, useOptions } from './options';
import { findPosition } from './place';
import { Stepper } from './stepper';
import { Button, Field, FormPage, Notice, Problem, Section } from './ui';
import { useUi } from './ui-theme';
import { useAction } from './use-action';
import { WhenField } from './when-field';

const VISIBILITIES: readonly Visibility[] = ['public', 'group', 'private'];

/** Organises a game, or changes one: what cannot change any more is left out. */
export function GameForm({
  start,
  bookings = [],
  venues = [],
  groups = [],
  editing = false,
  submit,
}: {
  start: GameDraft;
  bookings?: Booking[];
  venues?: Venue[];
  groups?: Group[];
  editing?: boolean;
  submit: (input: GameInput, draft: GameDraft) => Promise<void>;
}) {
  const { t, app, locale, cities } = useApp();
  const { colors, styles, isDark } = useUi();
  const options = useOptions();
  const [draft, setDraft] = useState(start);
  const [checked, setChecked] = useState(false);
  const [locating, setLocating] = useState(false);
  const { busy, error, run } = useAction();
  const set = (change: Partial<GameDraft>) => setDraft((now) => ({ ...now, ...change }));

  const booking = bookings.find((b) => b.id === draft.bookingId);
  const format = draft.source === 'booking' && booking ? booking.pitchFormat : draft.format;
  const sources: Source[] = bookings.length ? ['booking', 'venue', 'free'] : ['venue', 'free'];
  const visibilities = VISIBILITIES.filter((v) => v !== 'group' || groups.length > 0);

  // What the form can tell by itself, before asking the server.
  const missing: Partial<Record<string, string>> = {};
  if (draft.title.trim().length < 3)
    missing.title = t(draft.title.trim() ? 'field.too_short' : 'field.required');
  if (toCents(draft.price) === undefined) missing.pricePerPlayerCents = t('field.invalid');
  if (!editing && draft.source === 'free' && !draft.locationName.trim())
    missing.locationName = t('field.required');
  if (!editing && draft.source === 'venue' && !draft.venueId) missing.venueId = t('field.required');
  const problem = (field: string) =>
    (checked ? missing[field] : undefined) ?? fieldError(t, error, field);

  const send = () => {
    setChecked(true);
    if (Object.keys(missing).length) return;
    const full = { ...draft, format };
    void run(() => submit(toInput(full, cityCentre(cities, full.cityId)), full));
  };

  const locate = async () => {
    setLocating(true);
    const position = await findPosition(app, t('common.cancel'));
    setLocating(false);
    if (position) set({ position });
  };

  return (
    <FormPage>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {editing ? null : (
          <Section title={t('game.new.where')}>
            <Select
              label={t('game.where')}
              options={sources.map((value) => ({
                value,
                label: t(`game.new.source.${value}`),
              }))}
              value={draft.source}
              onChange={(source) => set({ source })}
            />
            {draft.source === 'booking' ? (
              <Select
                label={t('game.new.booking')}
                options={bookings.map((b) => ({
                  value: b.id,
                  label: `${b.venueName} · ${dateTime(b.startsAt, locale)}`,
                }))}
                value={draft.bookingId}
                onChange={(bookingId) => set({ bookingId, maxPlayers: undefined })}
              />
            ) : draft.source === 'venue' ? (
              <Select
                label={t('nav.venues')}
                options={venues.map((v) => ({ value: v.id, label: v.name }))}
                value={draft.venueId}
                onChange={(venueId) => set({ venueId })}
                hint={t('game.new.venueHint')}
                error={problem('venueId')}
              />
            ) : (
              <>
                <Field
                  label={t('game.locationName')}
                  placeholder={t('game.locationPlaceholder')}
                  value={draft.locationName}
                  onChangeText={(locationName) => set({ locationName })}
                  maxLength={120}
                  error={problem('locationName')}
                />
                <Select
                  label={t('auth.city')}
                  options={options.cities}
                  value={draft.cityId}
                  onChange={(cityId) => set({ cityId, position: undefined })}
                  error={problem('cityId')}
                />
                <Button
                  variant="quiet"
                  icon={draft.position ? 'check' : 'location'}
                  title={app.useMyPosition}
                  busy={locating}
                  onPress={locate}
                />
                <Text style={styles.muted}>
                  {draft.position ? app.positionSet : app.cityCentre}
                </Text>
              </>
            )}
          </Section>
        )}

        {draft.source === 'booking' ? null : (
          <Section title={t('game.new.when')}>
            <WhenField
              label={t('game.startsAt')}
              mode="datetime"
              value={draft.startsAt}
              min={localInput(new Date())}
              max={`${addDays(localDate(), 89)}T23:59`}
              onChange={(startsAt) => set({ startsAt })}
              error={problem('startsAt')}
            />
            <Select
              label={t('game.duration')}
              options={MINUTES.map((n) => ({
                value: String(n),
                label: t('common.minutes', { n }),
              }))}
              value={String(draft.minutes)}
              onChange={(n) => set({ minutes: Number(n) })}
            />
          </Section>
        )}

        <Section title={t('game.new.details')}>
          <Field
            label={t('game.titleField')}
            placeholder={t('game.titlePlaceholder')}
            value={draft.title}
            onChangeText={(title) => set({ title })}
            maxLength={80}
            error={problem('title')}
          />
          {editing || draft.source === 'booking' ? null : (
            <Select
              label={t('game.format')}
              options={options.formats}
              value={draft.format}
              onChange={(next) => set({ format: next, maxPlayers: undefined })}
            />
          )}
          <Select
            label={t('game.level')}
            options={options.gameLevels}
            value={draft.skillLevel}
            onChange={(skillLevel) => set({ skillLevel })}
          />
          <Stepper
            label={t('game.maxPlayers')}
            value={draft.maxPlayers ?? playersFor(format)}
            min={2}
            max={30}
            onChange={(maxPlayers) => set({ maxPlayers })}
            error={problem('maxPlayers')}
          />
          <Field
            label={t('game.pricePerPlayer')}
            optional
            placeholder="0"
            keyboardType="decimal-pad"
            value={draft.price}
            onChangeText={(price) => set({ price })}
            error={problem('pricePerPlayerCents')}
          />
          <Field
            label={t('game.description')}
            optional
            multiline
            maxLength={1000}
            value={draft.description}
            onChangeText={(description) => set({ description })}
            error={problem('description')}
          />
        </Section>

        {editing ? null : (
          <Section title={t('game.visibility')}>
            <SegmentedControl
              values={visibilities.map((v) => t(`visibility.${v}`))}
              selectedIndex={visibilities.indexOf(draft.visibility)}
              appearance={isDark ? 'dark' : 'light'}
              tintColor={process.env.EXPO_OS === 'android' ? colors.pitchFill : undefined}
              onChange={(e) => {
                const visibility = visibilities[e.nativeEvent.selectedSegmentIndex] ?? 'public';
                set({ visibility, groupId: draft.groupId ?? groups[0]?.id });
              }}
            />
            <Text style={styles.muted}>{t(`visibility.${draft.visibility}.hint`)}</Text>
            {draft.visibility === 'group' ? (
              <Select
                label={t('game.group')}
                options={groups.map((g) => ({ value: g.id, label: g.name }))}
                value={draft.groupId}
                onChange={(groupId) => set({ groupId })}
                error={problem('groupId')}
              />
            ) : null}
          </Section>
        )}

        <Problem error={error} />
        {checked && Object.keys(missing).length && !(error instanceof ApiFailure) ? (
          <Notice tone="danger" icon="alert" text={t('errors.validation_failed')} />
        ) : null}
        <View>
          <Button
            title={editing ? t('common.save') : t('game.create')}
            busy={busy}
            onPress={send}
          />
        </View>
      </ScrollView>
    </FormPage>
  );
}
