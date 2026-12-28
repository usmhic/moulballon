import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Text, View } from 'react-native';
import type {} from '#lib/api/types.js';
import { localDate, money, weekdayName } from '#lib/format.js';
import { api, ask } from '@/api';
import { sharePage } from '@/device/links';
import { openDirections } from '@/device/place';
import { freeInARow, priceOf } from '@/domain/slots';
import { Photos } from '@/parts/photos';
import { DayStrip, SlotGrid } from '@/parts/slot-picker';
import { useApp } from '@/state/app-state';
import { bookPitch } from '@/state/book';
import { pay } from '@/state/payment';
import { useAction } from '@/state/use-action';
import { useLoad } from '@/state/use-load';
import {
  BottomBar,
  Button,
  Chips,
  Field,
  FormPage,
  HeaderButton,
  LoadFailed,
  Loading,
  Notice,
  Page,
  Problem,
  Refresh,
  Row,
  Rows,
  Section,
  Segments,
  Tag,
  useUi,
} from '@/ui';

const METHODS = ['cash', 'online'] as const;

export default function VenuePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale, meta, user, withAccount } = useApp();
  const { colors, styles } = useUi();
  const today = localDate();
  const [pitchId, setPitchId] = useState<string>();
  const [date, setDate] = useState(today);
  const [chosen, setChosen] = useState<string | null>(null);
  const [count, setCount] = useState(1);
  const [method, setMethod] = useState<(typeof METHODS)[number]>('cash');
  const [notes, setNotes] = useState('');
  const action = useAction();

  const loadVenue = useCallback(
    () => ask(api.GET('/v1/venues/{id}', { params: { path: { id } } })),
    [id],
  );
  const venuePage = useLoad(loadVenue);
  const venue = venuePage.data;
  const pitches = venue?.pitches.filter((p) => p.active) ?? [];
  const pitch = pitches.find((p) => p.id === pitchId) ?? pitches[0];
  const shownPitch = pitch?.id;

  // Each answer remembers what it is about, so another day never shows yesterday's slots.
  const loadSlots = useCallback(async () => {
    if (!shownPitch) return null;
    const { slots } = await ask(
      api.GET('/v1/pitches/{id}/availability', {
        params: { path: { id: shownPitch }, query: { date } },
      }),
    );
    return { slots, key: `${shownPitch} ${date}` };
  }, [shownPitch, date]);
  const free = useLoad(loadSlots);
  const slots = free.data?.key === `${shownPitch} ${date}` ? free.data.slots : null;

  if (!venue)
    return venuePage.error ? (
      <LoadFailed error={venuePage.error} onRetry={venuePage.reload} />
    ) : (
      <Loading />
    );

  const row = freeInARow(slots ?? [], chosen);
  const start = row > 0 ? chosen : null;
  const lasting = Math.min(count, Math.max(row, 1));
  const online = method === 'online' && meta?.onlinePayments === true;

  const choose = (startsAt: string | null) => {
    setChosen(startsAt);
    setCount(1);
  };

  const book = () => {
    if (!pitch || !start || !withAccount()) return;
    const booked = action.run(async () => {
      const booking = await bookPitch({
        pitchId: pitch.id,
        startsAt: start,
        durationMinutes: lasting * pitch.slotMinutes,
        paymentMethod: online ? 'online' : 'cash',
        notes: notes.trim(),
      });
      choose(null);
      setNotes('');
      const outcome = booking.status === 'pending_payment' ? await pay(booking.id) : 'created';
      router.push({ pathname: '/bookings/[id]', params: { id: booking.id, payment: outcome } });
    });
    // Someone may have been faster: show what is left.
    void booked.then((ok) => (ok ? undefined : free.reload()));
  };

  return (
    <FormPage>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              icon="share"
              label={t('common.share')}
              onPress={() => sharePage(venue.name, `/venues/${venue.id}`)}
            />
          ),
        }}
      />
      <Page
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <Refresh
            refreshing={venuePage.refreshing}
            onRefresh={() => {
              void venuePage.refresh();
              void free.reload();
            }}
          />
        }
      >
        <View style={styles.card}>
          <Photos photos={venue.photos} />
          <View style={{ padding: 16, gap: 10 }}>
            <Text accessibilityRole="header" style={styles.h1}>
              {venue.name}
            </Text>
            {venue.description ? <Text style={styles.body}>{venue.description}</Text> : null}
            <View style={styles.wrap}>
              {venue.amenities.map((amenity) => (
                <Tag key={amenity} text={t(`amenity.${amenity}`)} />
              ))}
            </View>
          </View>
        </View>

        <Section title={t('venue.book')}>
          {!pitch ? (
            <Text style={styles.muted}>{t('venue.noPitches')}</Text>
          ) : (
            <>
              {pitches.length > 1 ? (
                <Chips
                  options={pitches.map((p) => p.id)}
                  value={pitch.id}
                  label={(value) => {
                    const p = pitches.find((x) => x.id === value);
                    return p ? `${p.name} · ${p.format}` : '';
                  }}
                  onChange={(value) => {
                    setPitchId(value);
                    choose(null);
                  }}
                />
              ) : null}
              <Text style={styles.muted}>
                {[
                  pitch.format,
                  t(`surface.${pitch.surface}`),
                  pitch.covered ? t('venue.covered') : '',
                  pitch.lit ? t('venue.lit') : '',
                  `${money(pitch.pricePerHourCents, locale)} / ${t('common.hour')}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <DayStrip
                value={date}
                onChange={(day) => {
                  setDate(day);
                  choose(null);
                }}
              />
              {slots === null ? (
                free.error ? (
                  <Problem error={free.error} />
                ) : (
                  <ActivityIndicator color={colors.pitch} style={{ padding: 24 }} />
                )
              ) : slots.length === 0 ? (
                <Notice tone="warning" icon="info" text={t('venue.closedThatDay')} />
              ) : (
                <SlotGrid slots={slots} value={start} onChange={choose} />
              )}
              {start ? (
                <View style={{ gap: 14 }}>
                  {row > 1 ? (
                    <View>
                      <Text style={styles.label}>{t('game.duration')}</Text>
                      <Segments
                        options={Array.from({ length: row }, (_, i) => ({
                          value: i + 1,
                          label: t('common.minutes', { n: (i + 1) * pitch.slotMinutes }),
                        }))}
                        value={lasting}
                        onChange={setCount}
                      />
                    </View>
                  ) : null}
                  {meta?.onlinePayments ? (
                    <View>
                      <Text style={styles.label}>{t('venue.payment')}</Text>
                      <Segments
                        options={METHODS.map((value) => ({ value, label: t(`payment.${value}`) }))}
                        value={method}
                        onChange={setMethod}
                      />
                    </View>
                  ) : null}
                  <Field
                    label={t('venue.notes')}
                    optional
                    maxLength={500}
                    value={notes}
                    onChangeText={setNotes}
                  />
                </View>
              ) : null}
              <Text style={styles.muted}>{t('booking.cancelPolicy')}</Text>
            </>
          )}
          <Problem error={action.error} />
        </Section>

        <Rows>
          <Row
            icon="pin"
            title={venue.address}
            note={t('game.directions')}
            onPress={() => openDirections(venue, venue.name)}
          />
          {venue.phone ? (
            <Row
              icon="phone"
              title={venue.phone}
              onPress={() => void Linking.openURL(`tel:${venue.phone}`).catch(() => undefined)}
            />
          ) : null}
          <Row
            icon="ball"
            title={t('venue.organizeHere')}
            onPress={() => {
              if (withAccount())
                router.push({ pathname: '/games/new', params: { venue: venue.id } });
            }}
          />
        </Rows>

        <Section title={t('venue.hours')}>
          {[1, 2, 3, 4, 5, 6, 0].map((weekday) => {
            const hours = venue.hours.find((h) => h.weekday === weekday);
            return (
              <View key={weekday} style={styles.between}>
                <Text style={styles.body}>{weekdayName(weekday, locale)}</Text>
                <Text style={[styles.body, !hours && { color: colors.muted }]}>
                  {hours ? `${hours.opensAt} – ${hours.closesAt}` : t('venue.closed')}
                </Text>
              </View>
            );
          })}
        </Section>
      </Page>
      {pitch && start ? (
        <BottomBar>
          <View>
            <Text style={styles.muted}>{t('booking.total')}</Text>
            <Text style={styles.h2}>{money(priceOf(slots ?? [], start, lasting), locale)}</Text>
          </View>
          <Button
            style={{ flex: 1 }}
            busy={action.busy}
            title={
              !user
                ? t('venue.signInToBook')
                : online
                  ? t('venue.bookAndPay')
                  : t('venue.confirmBooking')
            }
            onPress={book}
          />
        </BottomBar>
      ) : null}
    </FormPage>
  );
}
