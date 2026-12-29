import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { cancellableByVenue } from '#lib/bookings.js';
import { dateTime, longDate, money, time } from '#lib/format.js';
import { api, ask } from '@/api';
import { BookingTag } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { type PaymentOutcome, pay } from '@/state/payment';
import { useAction } from '@/state/use-action';
import { useLoad } from '@/state/use-load';
import {
  Button,
  LoadFailed,
  Loading,
  Notice,
  Page,
  Problem,
  Refresh,
  Row,
  Rows,
  Section,
  useUi,
} from '@/ui';

/** How long a booking waits for its payment, and until when players can cancel. */
const PAYMENT_WINDOW = 15 * 60_000;
const CANCEL_BEFORE = 2 * 3_600_000;

export default function BookingPage() {
  const { id, payment } = useLocalSearchParams<{ id: string; payment?: string }>();
  const { t, app, locale, user, meta } = useApp();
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
  const cancellable =
    cancellableByVenue(b) && (!mine || Date.parse(b.startsAt) - CANCEL_BEFORE > now);
  // The venue says afterwards whether they came.
  const askable = !mine && b.status === 'confirmed' && !upcoming;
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
  const mark = (status: 'completed' | 'no_show') =>
    void action.run(async () => {
      setData(
        await ask(
          api.POST('/v1/owner/bookings/{id}/status', {
            params: { path: { id } },
            body: { status },
          }),
        ),
      );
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
    <Page refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}>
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

      {askable ? (
        <Section title={app.didTheyCome}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              style={{ flex: 1 }}
              icon="check"
              title={t('owner.markCompleted')}
              busy={action.busy}
              onPress={() => mark('completed')}
            />
            <Button
              style={{ flex: 1 }}
              variant="danger"
              title={t('owner.markNoShow')}
              busy={action.busy}
              onPress={() => mark('no_show')}
            />
          </View>
        </Section>
      ) : null}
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
          {mine ? (
            <Text style={[styles.muted, { textAlign: 'center' }]}>{t('booking.cancelPolicy')}</Text>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}
