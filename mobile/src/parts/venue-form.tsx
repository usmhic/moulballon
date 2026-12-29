import { useState } from 'react';
import { Text, View } from 'react-native';
import { cityCentre } from '#lib/cities.js';
import { fieldError } from '@/api';
import { findPosition } from '@/device/place';
import {
  type VenueDraft,
  type VenueInput,
  toVenueInput,
  venueProblems,
} from '@/domain/venue-draft';
import { useApp } from '@/state/app-state';
import { useOptions } from '@/state/options';
import { useAction } from '@/state/use-action';
import {
  Button,
  Checks,
  Field,
  FieldNote,
  FormPage,
  Notice,
  Page,
  Problem,
  Section,
  Select,
  useUi,
} from '@/ui';

/** What a venue is and where: a new one, or one that changes. */
export function VenueForm({
  start,
  action,
  submit,
}: {
  start: VenueDraft;
  /** What the button says. */
  action: string;
  submit: (input: VenueInput) => Promise<void>;
}) {
  const { t, app, cities, meta } = useApp();
  const { styles } = useUi();
  const options = useOptions();
  const [draft, setDraft] = useState(start);
  const [checked, setChecked] = useState(false);
  const [locating, setLocating] = useState(false);
  const [moved, setMoved] = useState(false);
  const { busy, error, run } = useAction();
  const set = (change: Partial<VenueDraft>) => setDraft((now) => ({ ...now, ...change }));

  const missing = venueProblems(draft);
  const problem = (field: keyof VenueDraft) => {
    const found = checked && missing[field];
    return found ? t(`field.${found}`) : fieldError(t, error, field);
  };

  const send = () => {
    setChecked(true);
    if (missing.name || missing.address) return;
    void run(() => submit(toVenueInput(draft, cityCentre(cities, draft.cityId))));
  };
  const locate = async () => {
    setLocating(true);
    const position = await findPosition(app, t('common.cancel'));
    setLocating(false);
    if (!position) return;
    set({ position });
    setMoved(true);
  };

  return (
    <FormPage>
      <Page keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Section>
          <Field
            label={t('owner.venue.name')}
            value={draft.name}
            onChangeText={(name) => set({ name })}
            maxLength={80}
            error={problem('name')}
          />
          <Select
            label={t('auth.city')}
            options={options.cities}
            value={draft.cityId}
            // The old spot is in another city.
            onChange={(cityId) => set({ cityId, position: undefined })}
            error={problem('cityId')}
          />
          <Field
            label={t('owner.venue.address')}
            value={draft.address}
            onChangeText={(address) => set({ address })}
            maxLength={200}
            autoComplete="street-address"
            error={problem('address')}
          />
          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { marginBottom: 0 }]}>{t('owner.venue.location')}</Text>
            <Button
              variant="quiet"
              icon="location"
              title={app.useMyPosition}
              busy={locating}
              onPress={() => void locate()}
            />
            {moved ? (
              <Notice icon="done" text={app.positionSet} />
            ) : draft.position ? null : (
              <FieldNote hint={app.cityCentre} />
            )}
          </View>
        </Section>
        <Section>
          <Field
            label={t('common.phone')}
            optional
            value={draft.phone}
            onChangeText={(phone) => set({ phone })}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="+212 5…"
            error={problem('phone')}
          />
          <Field
            label={t('owner.venue.description')}
            optional
            multiline
            maxLength={2000}
            placeholder={t('owner.venue.descriptionPlaceholder')}
            value={draft.description}
            onChangeText={(description) => set({ description })}
            error={problem('description')}
          />
          <Checks
            label={t('owner.venue.amenities')}
            options={(meta?.amenities ?? []).map((value) => ({
              value,
              label: t(`amenity.${value}`),
            }))}
            value={draft.amenities}
            onChange={(amenities) => set({ amenities })}
          />
        </Section>
        <Problem error={error} />
        <Button title={action} busy={busy} onPress={send} />
      </Page>
    </FormPage>
  );
}
