import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import type { Pitch } from '#lib/api/types.js';
import { addDays, casablancaToUtc, dateTime, localDate, localInput } from '#lib/format.js';
import { api, ask, fieldError } from '@/api';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useLoad } from '@/state/use-load';
import {
  Button,
  Field,
  FormPage,
  HeaderButton,
  LoadFailed,
  Loading,
  Page,
  Problem,
  Row,
  Rows,
  Section,
  Select,
  useUi,
  WhenField,
} from '@/ui';

const closuresOf = async ({ id, name }: Pitch) =>
  (await ask(api.GET('/v1/pitches/{id}/closures', { params: { path: { id } } }))).map(
    (closure) => ({ ...closure, pitchId: id, pitchName: name }),
  );

/** When pitches cannot be booked although the venue is open: maintenance, a tournament, a holiday. */
export default function ClosuresPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale } = useApp();
  const { styles } = useUi();
  const load = useCallback(async () => {
    const { pitches } = await ask(api.GET('/v1/venues/{id}', { params: { path: { id } } }));
    const closures = (await Promise.all(pitches.map(closuresOf)))
      .flat()
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return { pitches, closures };
  }, [id]);
  const { data, error, reload } = useLoad(load);
  const [pitchId, setPitchId] = useState('all');
  const [startsAt, setStartsAt] = useState(() => `${addDays(localDate(), 1)}T09:00`);
  const [endsAt, setEndsAt] = useState(() => `${addDays(localDate(), 1)}T18:00`);
  const [reason, setReason] = useState('');
  const adding = useAction();
  const removal = useAction();
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const add = () => {
    const body = {
      startsAt: casablancaToUtc(startsAt),
      endsAt: casablancaToUtc(endsAt),
      reason: reason.trim(),
    };
    const added = adding.run(async () => {
      for (const pitch of data.pitches)
        if (pitchId === 'all' || pitch.id === pitchId)
          await ask(
            api.POST('/v1/pitches/{id}/closures', { params: { path: { id: pitch.id } }, body }),
          );
      setReason('');
    });
    // Also when one pitch said no: the others may be closed by now.
    void added.then(reload);
  };
  const remove = (from: string, closureId: string) =>
    void removal.run(async () => {
      await ask(
        api.DELETE('/v1/pitches/{id}/closures/{closureId}', {
          params: { path: { id: from, closureId } },
        }),
      );
      await reload();
    });

  return (
    <FormPage>
      <Page keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Text style={styles.muted}>{t('owner.closures.hint')}</Text>
        <Rows>
          {data.closures.map((closure) => (
            <Row
              key={closure.id}
              icon="door"
              title={`${dateTime(closure.startsAt, locale)} → ${dateTime(closure.endsAt, locale)}`}
              note={[closure.pitchName, closure.reason].filter(Boolean).join(' · ')}
              buttons={
                <HeaderButton
                  icon="delete"
                  label={t('common.delete')}
                  onPress={() => remove(closure.pitchId, closure.id)}
                />
              }
            />
          ))}
        </Rows>
        <Problem error={removal.error} />
        <Section title={t('owner.closures.add')}>
          {data.pitches.length > 1 ? (
            <Select
              label={t('booking.pitch')}
              options={[
                { value: 'all', label: t('owner.closures.allPitches') },
                ...data.pitches.map((pitch) => ({ value: pitch.id, label: pitch.name })),
              ]}
              value={pitchId}
              onChange={setPitchId}
            />
          ) : null}
          <WhenField
            label={t('owner.closures.from')}
            mode="datetime"
            min={localInput(new Date().toISOString())}
            value={startsAt}
            onChange={(value) => {
              setStartsAt(value);
              // The end never comes before the start.
              if (value >= endsAt) setEndsAt(`${value.slice(0, 10)}T23:59`);
            }}
            error={fieldError(t, adding.error, 'startsAt')}
          />
          <WhenField
            label={t('owner.closures.to')}
            mode="datetime"
            min={startsAt}
            value={endsAt}
            onChange={setEndsAt}
            error={fieldError(t, adding.error, 'endsAt')}
          />
          <Field
            label={t('owner.closures.reason')}
            optional
            placeholder={t('owner.closures.reasonPlaceholder')}
            value={reason}
            onChangeText={setReason}
            maxLength={200}
            error={fieldError(t, adding.error, 'reason')}
          />
          <Problem error={adding.error} />
          <Button
            title={t('owner.closures.add')}
            busy={adding.busy}
            disabled={data.pitches.length === 0}
            onPress={add}
          />
        </Section>
      </Page>
    </FormPage>
  );
}
