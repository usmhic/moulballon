<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { cancellableByVenue } from '#lib/bookings.js';
  import BookingStatus from '#lib/components/BookingStatus.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { dateTime, longDate, money, time } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const b = $derived(data.booking);
  const mine = $derived(page.data.user?.id === b.bookerId);
  const upcoming = $derived(new Date(b.startsAt) > new Date());
  const back = $derived(
    mine ? '/bookings' : page.data.user?.role === 'admin' ? '/admin/bookings' : '/owner/bookings',
  );
  // Players can cancel up to 2 hours before kickoff; the venue any time before the end.
  const cancellable = $derived(
    cancellableByVenue(b) && (!mine || new Date(b.startsAt).getTime() - 2 * 3600_000 > Date.now()),
  );
  const payable = $derived(
    mine && b.status === 'pending_payment' && b.paymentMethod === 'online' && data.onlinePayments,
  );
  const payBefore = $derived(new Date(new Date(b.createdAt).getTime() + 15 * 60_000));
  let confirming = $state(false);
</script>

<svelte:head><title>{i18n.t('booking.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-2xl">
  <a href={back} class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('bookings.title')}
  </a>

  {#if data.payment === 'success'}
    <p role="status" class="mb-4 rounded-xl bg-pitch-50 p-4 text-sm font-medium text-pitch-800">
      {i18n.t('booking.paid')}
    </p>
  {:else if data.payment === 'failed'}
    <p role="alert" class="mb-4 rounded-xl bg-red-50 p-4 text-sm font-medium text-red-700">
      {i18n.t('booking.paymentFailed')}
    </p>
  {:else if data.created && b.status === 'confirmed'}
    <p role="status" class="mb-4 rounded-xl bg-pitch-50 p-4 text-sm font-medium text-pitch-800">
      {i18n.t('booking.created')}
    </p>
  {/if}

  <section class="card p-6">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="text-sm text-muted">{i18n.t('booking.title')}</p>
        <h1 class="h1 mt-1">{b.venueName}</h1>
        <p class="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Icon name="pin" size={16} />{b.venueAddress}
        </p>
      </div>
      <BookingStatus status={b.status} />
    </div>

    <dl class="mt-6 grid grid-cols-2 gap-4 text-sm">
      <div>
        <dt class="text-muted">{i18n.t('booking.date')}</dt>
        <dd class="mt-0.5 font-semibold">{longDate(b.startsAt, i18n.locale)}</dd>
      </div>
      <div>
        <dt class="text-muted">{i18n.t('booking.time')}</dt>
        <dd class="mt-0.5 font-semibold">
          {time(b.startsAt, i18n.locale)} – {time(b.endsAt, i18n.locale)}
        </dd>
      </div>
      <div>
        <dt class="text-muted">{i18n.t('booking.pitch')}</dt>
        <dd class="mt-0.5 font-semibold">{b.pitchName} · {b.pitchFormat}</dd>
      </div>
      <div>
        <dt class="text-muted">{i18n.t('booking.total')}</dt>
        <dd class="mt-0.5 font-semibold">
          {money(b.priceCents, i18n.locale)} · {i18n.t(`payment.${b.paymentMethod}`)}
        </dd>
      </div>
      {#if !mine}
        <div>
          <dt class="text-muted">{i18n.t('booking.bookedBy')}</dt>
          <dd class="mt-0.5 font-semibold">{b.bookerName}</dd>
        </div>
        {#if b.bookerPhone}<div>
            <dt class="text-muted">{i18n.t('common.phone')}</dt>
            <dd class="mt-0.5 font-semibold">
              <a class="link" href="tel:{b.bookerPhone}">{b.bookerPhone}</a>
            </dd>
          </div>{/if}
      {/if}
      {#if b.notes}<div class="col-span-2">
          <dt class="text-muted">{i18n.t('venue.notes')}</dt>
          <dd class="mt-0.5">{b.notes}</dd>
        </div>{/if}
      {#if b.cancelledAt}
        <div class="col-span-2">
          <dt class="text-muted">{i18n.t('booking.cancelledAt')}</dt>
          <dd class="mt-0.5">
            {dateTime(b.cancelledAt, i18n.locale)}{b.cancelReason ? ` · ${b.cancelReason}` : ''}
          </dd>
        </div>
      {/if}
    </dl>

    <FormMessage {form} success={i18n.t('booking.cancelled')} />

    {#if payable}
      <div class="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
        <p>{i18n.t('booking.payBefore', { time: time(payBefore, i18n.locale) })}</p>
        <form method="POST" action="?/pay" class="mt-3">
          <button class="btn-primary">
            <Icon name="card" size={18} />{i18n.t('booking.payNow', {
              amount: money(b.priceCents, i18n.locale),
            })}
          </button>
        </form>
      </div>
    {:else if mine && b.status === 'confirmed' && b.paymentMethod === 'cash' && upcoming}
      <p class="mt-6 rounded-xl bg-surface p-4 text-sm">{i18n.t('booking.payOnSite')}</p>
    {/if}

    <div class="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
      <a href="/venues/{b.venueId}" class="btn-secondary">
        <Icon name="pitch" size={18} />{i18n.t('booking.viewVenue')}
      </a>
      {#if mine && b.status === 'confirmed' && upcoming}
        <a href="/games/new?booking={b.id}" class="btn-secondary">
          <Icon name="users" size={18} />{i18n.t('booking.makeGame')}
        </a>
      {/if}
      {#if cancellable && !confirming}
        <button type="button" class="btn-ghost text-red-700" onclick={() => (confirming = true)}>
          {i18n.t('booking.cancel')}
        </button>
      {/if}
    </div>

    {#if cancellable && confirming}
      <form
        method="POST"
        action="?/cancel"
        use:enhance
        class="mt-4 flex flex-col gap-3 rounded-xl border border-red-200 p-4"
      >
        <label class="label" for="reason">
          {i18n.t('booking.cancelReason')}
          <span class="font-normal text-muted">({i18n.t('common.optional')})</span>
        </label>
        <input class="input" id="reason" name="reason" maxlength="200" />
        <div class="flex gap-2">
          <button class="btn-danger">{i18n.t('booking.confirmCancel')}</button>
          <button type="button" class="btn-ghost" onclick={() => (confirming = false)}>
            {i18n.t('common.back')}
          </button>
        </div>
      </form>
    {/if}
  </section>
</div>
