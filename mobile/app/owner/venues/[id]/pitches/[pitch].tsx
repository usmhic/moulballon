import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import type { Pitch } from '#lib/api/types.js';
import { api, ask, fieldError } from '@/api';
import {
  type PitchDraft,
  fromPitch,
  newPitch,
  pitchProblems,
  toPitchInput,
} from '@/domain/venue-draft';
import { useApp } from '@/state/app-state';
import { MINUTES, useOptions } from '@/state/options';
import { useAction } from '@/state/use-action';
import { useVenue } from '@/state/use-venue';
import {
  Button,
  Field,
  FormPage,
  LoadFailed,
  Loading,
  Page,
  Problem,
  Section,
  Segments,
  Select,
  Toggle,
  useUi,
} from '@/ui';

/** One pitch of a venue; its address ends in `new` until it exists. */
export default function PitchPage() {
  const { id, pitch: pitchId } = useLocalSearchParams<{ id: string; pitch: string }>();
  const { data: venue, error, reload } = useVenue(id);
  if (!venue) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  return <PitchForm venueId={id} pitch={venue.pitches.find((p) => p.id === pitchId)} />;
}

function PitchForm({ venueId, pitch }: { venueId: string; pitch: Pitch | undefined }) {
  const { t } = useApp();
  const { styles } = useUi();
  const options = useOptions();
  const [draft, setDraft] = useState(() => (pitch ? fromPitch(pitch) : newPitch()));
  const [checked, setChecked] = useState(false);
  const saving = useAction();
  const removal = useAction();
  const set = (change: Partial<PitchDraft>) => setDraft((now) => ({ ...now, ...change }));

  const missing = pitchProblems(draft);
  const problem = (field: keyof PitchDraft, sent: string = field) => {
    const found = checked && missing[field];
    return found ? t(`field.${found}`) : fieldError(t, saving.error, sent);
  };

  const save = () => {
    setChecked(true);
    if (missing.name || missing.price) return;
    void saving.run(async () => {
      const body = toPitchInput(draft, !pitch);
      await ask(
        pitch
          ? api.PATCH('/v1/pitches/{id}', { params: { path: { id: pitch.id } }, body })
          : api.POST('/v1/venues/{id}/pitches', { params: { path: { id: venueId } }, body }),
      );
      router.back();
    });
  };
  const confirmRemoval = (gone: Pitch) =>
    Alert.alert(t('common.delete'), gone.name, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () =>
          void removal.run(async () => {
            await ask(api.DELETE('/v1/pitches/{id}', { params: { path: { id: gone.id } } }));
            router.back();
          }),
      },
    ]);

  return (
    <FormPage>
      <Stack.Screen options={{ title: pitch?.name ?? t('owner.pitch.add') }} />
      <Page keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Section>
          <Field
            label={t('owner.pitch.name')}
            placeholder={t('owner.pitch.namePlaceholder')}
            value={draft.name}
            onChangeText={(name) => set({ name })}
            maxLength={60}
            error={problem('name')}
          />
          <Field
            label={t('owner.pitch.price')}
            placeholder="300"
            value={draft.price}
            onChangeText={(price) => set({ price })}
            keyboardType="decimal-pad"
            error={problem('price', 'pricePerHourCents')}
          />
          <Select
            label={t('game.format')}
            options={options.formats}
            value={draft.format}
            onChange={(format) => set({ format })}
          />
          <Select
            label={t('owner.pitch.surface')}
            options={options.surfaces}
            value={draft.surface}
            onChange={(surface) => set({ surface })}
          />
          <View>
            <Text style={styles.label}>{t('owner.pitch.slot')}</Text>
            <Segments
              options={MINUTES.map((value) => ({
                value,
                label: t('common.minutes', { n: value }),
              }))}
              value={draft.slotMinutes}
              onChange={(slotMinutes) => set({ slotMinutes })}
            />
          </View>
        </Section>
        <Section>
          <Toggle
            label={t('venue.covered')}
            value={draft.covered}
            onChange={(covered) => set({ covered })}
          />
          <Toggle label={t('venue.lit')} value={draft.lit} onChange={(lit) => set({ lit })} />
          {pitch ? (
            <Toggle
              label={t('owner.pitch.active')}
              value={draft.active}
              onChange={(active) => set({ active })}
            />
          ) : null}
        </Section>
        <Problem error={saving.error ?? removal.error} />
        <Button
          title={t(pitch ? 'common.save' : 'owner.pitch.add')}
          busy={saving.busy}
          onPress={save}
        />
        {pitch ? (
          <Button
            variant="danger"
            icon="delete"
            title={t('common.delete')}
            busy={removal.busy}
            onPress={() => confirmRemoval(pitch)}
          />
        ) : null}
      </Page>
    </FormPage>
  );
}
