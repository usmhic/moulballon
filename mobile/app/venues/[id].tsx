import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { Booking } from '#lib/api/types.js';
import { addDays, localDate, longDate, money, time, weekdayName } from '#lib/format.js';
import { api, ask, isOffline } from '@/api';
import { useApp } from '@/app-state';
import { PitchPicture } from '@/cards';
import { haptics } from '@/haptics';
import { sharePage } from '@/links';
import { pay } from '@/payment';
import { openDirections } from '@/place';
import { freeInARow, priceOf } from '@/slots';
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
  Problem,
  Refresh,
  Row,
  Rows,
  Section,
  Tag,
  Touch,
} from '@/ui';
import { useUi } from '@/ui-theme';
import { useAction } from '@/use-action';
import { useLoad } from '@/use-load';

const METHODS = ['cash', 'online'] as const;

export default function VenuePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale, meta, user, withAccount } = useApp();
  const { colors, styles, brand, isDark } = useUi();
  const { width } = useWindowDimensions();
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
      const wanted = { pitchId: pitch.id, startsAt: start };
      let booking: Booking;
      try {
        booking = await ask(
          api.POST('/v1/bookings', {
            body: {
              ...wanted,
              durationMinutes: lasting * pitch.slotMinutes,
              paymentMethod: online ? 'online' : 'cash',
              notes: notes.trim(),
            },
          }),
        );
      } catch (e) {
        // The answer can get lost after the pitch was booked: look before saying it failed.
        const made = isOffline(e) ? await findBooking(wanted) : undefined;
        if (!made) throw e;
        booking = made;
      }
      choose(null);
      setNotes('');
      const outcome = booking.status === 'pending_payment' ? await pay(booking.id) : 'created';
      router.push({ pathname: '/bookings/[id]', params: { id: booking.id, payment: outcome } });
    });
    // Someone may have been faster: show what is left.
    void booked.then((ok) => (ok ? undefined : free.reload()));
  };

  const day = (value: string) =>
    value === today
      ? t('common.today')
      : value === addDays(today, 1)
        ? t('common.tomorrow')
        : weekdayName(new Date(`${value}T12:00:00Z`).getUTCDay(), locale, 'short');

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
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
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
          {venue.photos.length > 1 ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
              {venue.photos.map((photo, i) => (
                <View key={photo.id} accessible accessibilityLabel={t('venue.photo', { n: i + 1 })}>
                  <PitchPicture url={photo.url} style={{ width: width - 32, height: 200 }} />
                </View>
              ))}
            </ScrollView>
          ) : (
            <PitchPicture
              url={venue.photos[0]?.url}
              style={{ height: venue.photos.length ? 200 : 120 }}
            />
          )}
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
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
                style={{ marginHorizontal: -16, flexGrow: 0 }}
              >
                {Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((value, i) => {
                  const selected = value === date;
                  const color = selected ? brand.white : colors.ink;
                  return (
                    <Touch
                      key={value}
                      testID={`day-${i}`}
                      accessibilityLabel={longDate(`${value}T12:00:00Z`, locale)}
                      accessibilityState={{ selected }}
                      onPress={() => {
                        haptics.select();
                        setDate(value);
                        choose(null);
                      }}
                      style={{
                        minWidth: 62,
                        alignItems: 'center',
                        borderRadius: 14,
                        borderCurve: 'continuous',
                        overflow: 'hidden',
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        backgroundColor: selected ? colors.pitchFill : colors.soft,
                      }}
                    >
                      <Text style={{ color, fontSize: 13 }}>{day(value)}</Text>
                      <Text style={[styles.number, { color, fontSize: 19, lineHeight: 26 }]}>
                        {Number(value.slice(8))}
                      </Text>
                    </Touch>
                  );
                })}
              </ScrollView>
              {slots === null ? (
                free.error ? (
                  <Problem error={free.error} />
                ) : (
                  <ActivityIndicator color={colors.pitch} style={{ padding: 24 }} />
                )
              ) : slots.length === 0 ? (
                <Notice tone="warning" icon="info" text={t('venue.closedThatDay')} />
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {slots.map((slot) => {
                    const selected = slot.startsAt === start;
                    return (
                      <Touch
                        key={slot.startsAt}
                        accessibilityState={{ selected, disabled: !slot.available }}
                        disabled={!slot.available}
                        onPress={() => {
                          haptics.select();
                          choose(slot.startsAt);
                        }}
                        style={{
                          flexBasis: '22%',
                          flexGrow: 1,
                          minHeight: 46,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: 12,
                          borderCurve: 'continuous',
                          overflow: 'hidden',
                          borderWidth: 1,
                          borderColor: selected ? colors.pitchFill : colors.line,
                          backgroundColor: selected ? colors.pitchFill : colors.surface,
                        }}
                      >
                        <Text
                          style={{
                            color: selected
                              ? brand.white
                              : slot.available
                                ? colors.ink
                                : colors.muted,
                            fontSize: 16,
                            fontWeight: '600',
                            fontVariant: ['tabular-nums'],
                            textDecorationLine: slot.available ? 'none' : 'line-through',
                          }}
                        >
                          {time(slot.startsAt, locale)}
                        </Text>
                      </Touch>
                    );
                  })}
                  {/* Keeps the last line as wide as the others. */}
                  {[1, 2, 3].map((n) => (
                    <View key={n} style={{ flexBasis: '22%', flexGrow: 1 }} />
                  ))}
                </View>
              )}
              {start ? (
                <View style={{ gap: 14 }}>
                  {row > 1 ? (
                    <View>
                      <Text style={styles.label}>{t('game.duration')}</Text>
                      <SegmentedControl
                        values={Array.from({ length: row }, (_, i) =>
                          t('common.minutes', { n: (i + 1) * pitch.slotMinutes }),
                        )}
                        selectedIndex={lasting - 1}
                        appearance={isDark ? 'dark' : 'light'}
                        tintColor={process.env.EXPO_OS === 'android' ? colors.pitchFill : undefined}
                        onChange={(e) => setCount(e.nativeEvent.selectedSegmentIndex + 1)}
                      />
                    </View>
                  ) : null}
                  {meta?.onlinePayments ? (
                    <View>
                      <Text style={styles.label}>{t('venue.payment')}</Text>
                      <SegmentedControl
                        values={METHODS.map((m) => t(`payment.${m}`))}
                        selectedIndex={METHODS.indexOf(method)}
                        appearance={isDark ? 'dark' : 'light'}
                        tintColor={process.env.EXPO_OS === 'android' ? colors.pitchFill : undefined}
                        onChange={(e) =>
                          setMethod(METHODS[e.nativeEvent.selectedSegmentIndex] ?? 'cash')
                        }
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
      </ScrollView>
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

async function findBooking(wanted: { pitchId: string; startsAt: string }) {
  try {
    const mine = await ask(api.GET('/v1/me/bookings', { params: { query: { limit: 50 } } }));
    return mine.items.find(
      (b) =>
        b.pitchId === wanted.pitchId &&
        Date.parse(b.startsAt) === Date.parse(wanted.startsAt) &&
        (b.status === 'confirmed' || b.status === 'pending_payment'),
    );
  } catch {
    return undefined;
  }
}
