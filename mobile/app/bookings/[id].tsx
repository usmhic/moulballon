import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { dateTime, longDate, money, time } from '#lib/format.js';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { BookingTag } from '@/cards';
import { type PaymentOutcome, pay } from '@/payment';
import { Button, LoadFailed, Loading, Notice, Problem, Refresh, Row, Rows, Section } from '@/ui';
import { useUi } from '@/ui-theme';
import { useAction } from '@/use-action';
import { useLoad } from '@/use-load';

/** How long a booking waits for its payment, and until when players can cancel. */
const PAYMENT_WINDOW = 15 * 60_000;
const CANCEL_BEFORE = 2 * 3_600_000;

export default function BookingPage() {
  const { id, payment } = useLocalSearchParams<{ id: string; payment?: string }>();
  const { t, locale, user, meta } = useApp();
  const { styles } = useUi();
  const [latest, setLatest] = useState<PaymentOutcome>();
  const outcome = latest ?? (payment as PaymentOutcome | 'created' | undefined);
  const load = useCallback(
    () => ask(api.GET('/v1/bookings/{id}', { params: { path: { id } } })),
    [id],
  );
  const { data: b, error, refreshing, refresh, reload, setData } = useLoad(load);
  const action = useAction();
  if (!b) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const mine = user?.id === b.bookerId;
  const now = Date.now();
  const upcoming = Date.parse(b.startsAt) > now;
  const active = b.status === 'confirmed' || b.status === 'pending_payment';
  const cancellable =
    active && (mine ? Date.parse(b.startsAt) - CANCEL_BEFORE > now : Date.parse(b.endsAt) > now);
  const payable =
    mine &&
    b.status === 'pending_payment' &&
    b.paymentMethod === 'online' &&
    meta?.onlinePayments === true;

  const payNow = () =>
    void action.run(async () => {
      setLatest(await pay(b.id));
      await reload();
    });
  const cancel = () =>
    Alert.alert(t('booking.cancel'), `${b.venueName}\n${dateTime(b.startsAt, locale)}`, [
      { text: t('common.notNow'), style: 'cancel' },
      {
        text: t('booking.confirmCancel'),
        style: 'destructive',
        onPress: () =>
          void action.run(async () => {
            setData(
              await ask(
                api.POST('/v1/bookings/{id}/cancel', { params: { path: { id } }, body: {} }),
              ),
            );
          }),
      },
    ]);

  return (
    <ScrollView
      style={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.page}
      refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
    >
      {b.status === 'confirmed' && (outcome === 'success' || outcome === 'later') ? (
        <Notice icon="done" text={t('booking.paid')} />
      ) : b.status === 'confirmed' && outcome === 'created' ? (
        <Notice icon="done" text={t('booking.created')} />
      ) : b.status === 'pending_payment' && outcome === 'failed' ? (
        <Notice tone="danger" icon="alert" text={t('booking.paymentFailed')} />
      ) : null}
      <Problem error={action.error} />

      <Section>
        <View style={{ flexDirection: 'row' }}>
          <BookingTag status={b.status} />
        </View>
        <Text accessibilityRole="header" style={styles.h1}>
          {b.venueName}
        </Text>
        {payable ? (
          <>
            <Notice
              tone="warning"
              icon="clock"
              text={t('booking.payBefore', {
                time: time(new Date(Date.parse(b.createdAt) + PAYMENT_WINDOW), locale),
              })}
            />
            <Button
              icon="card"
              title={t('booking.payNow', { amount: money(b.priceCents, locale) })}
              busy={action.busy}
              onPress={payNow}
            />
          </>
        ) : mine && b.status === 'confirmed' && b.paymentMethod === 'cash' && upcoming ? (
          <Notice icon="cash" text={t('booking.payOnSite')} />
        ) : null}
      </Section>

      <Rows>
        <Row
          icon="calendar"
          title={longDate(b.startsAt, locale)}
          note={`${time(b.startsAt, locale)} – ${time(b.endsAt, locale)}`}
        />
        <Row icon="pitch" title={b.pitchName} note={b.pitchFormat} />
        <Row
          icon={b.paymentMethod === 'online' ? 'card' : 'cash'}
          title={money(b.priceCents, locale)}
          note={t(`payment.${b.paymentMethod}`)}
        />
        <Row
          icon="pin"
          title={b.venueAddress}
          note={t('booking.viewVenue')}
          onPress={() => router.push(`/venues/${b.venueId}`)}
        />
        {mine ? null : <Row icon="person" title={b.bookerName} note={t('booking.bookedBy')} />}
        {!mine && b.bookerPhone ? (
          <Row
            icon="phone"
            title={b.bookerPhone}
            onPress={() => void Linking.openURL(`tel:${b.bookerPhone}`).catch(() => undefined)}
          />
        ) : null}
        {b.notes ? <Row icon="info" title={b.notes} note={t('venue.notes')} /> : null}
        {b.cancelledAt ? (
          <Row
            icon="close"
            title={dateTime(b.cancelledAt, locale)}
            note={[t('booking.cancelledAt'), b.cancelReason].filter(Boolean).join(' · ')}
          />
        ) : null}
      </Rows>

      {mine && b.status === 'confirmed' && upcoming ? (
        <Button
          icon="ball"
          title={t('booking.makeGame')}
          onPress={() => router.push({ pathname: '/games/new', params: { booking: b.id } })}
        />
      ) : null}
      {cancellable ? (
        <>
          <Button
            variant="danger"
            title={t('booking.cancel')}
            busy={action.busy}
            onPress={cancel}
          />
          <Text style={[styles.muted, { textAlign: 'center' }]}>{t('booking.cancelPolicy')}</Text>
        </>
      ) : null}
    </ScrollView>
  );
}
