<script lang="ts">
  import type { PageProps } from './$types';
  import { bookingStatuses, cancellableByVenue } from '#lib/bookings.js';
  import BookingStatus from '#lib/components/BookingStatus.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import ConfirmButton from '#lib/components/workspace/ConfirmButton.svelte';
  import Filters from '#lib/components/workspace/Filters.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Pager from '#lib/components/workspace/Pager.svelte';
  import { dateTime, money } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
</script>

<PageHead title={i18n.t('owner.bookings')} />
<Filters
  search={i18n.t('admin.searchBookings')}
  choices={[
    {
      name: 'status',
      label: i18n.t('owner.status'),
      options: bookingStatuses.map((s) => ({ value: s, label: i18n.t(`bookingStatus.${s}`) })),
    },
    {
      name: 'refundDue',
      label: i18n.t('admin.refund'),
      options: [{ value: '1', label: i18n.t('admin.refundDue') }],
    },
  ]}
/>

{#if data.list.items.length === 0}
  <div class="mt-4"><EmptyState icon="calendar" title={i18n.t('workspace.noMatch')} /></div>
{:else}
  <ul class="card mt-4 divide-y divide-line">
    {#each data.list.items as b (b.id)}
      {@const what = `${b.venueName}, ${dateTime(b.startsAt, i18n.locale)}`}
      <li class="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
        <div class="min-w-0 basis-80 grow">
          <p class="flex flex-wrap items-center gap-2">
            <a href="/bookings/{b.id}" class="font-semibold hover:underline">
              {dateTime(b.startsAt, i18n.locale)}
            </a>
            <BookingStatus status={b.status} />
            {#if b.refundDue}
              <span class="chip bg-bib-100 text-bib-700">{i18n.t('admin.refundDue')}</span>
            {/if}
          </p>
          <p class="text-sm">{b.venueName} · {b.pitchName}</p>
          <p class="text-sm break-words text-muted">
            {b.bookerName} · <bdi>{b.bookerEmail}</bdi>
          </p>
          <p class="mt-0.5 text-xs text-muted">
            {money(b.priceCents, i18n.locale)} · {i18n.t(
              `payment.${b.paymentMethod}`,
            )}{b.cancelReason ? ` · ${b.cancelReason}` : ''}
          </p>
        </div>
        <div class="-mx-3 flex flex-wrap sm:mx-0">
          {#if b.refundDue}
            <ConfirmButton
              action="refunded"
              values={{ id: b.id }}
              label={i18n.t('admin.markRefunded')}
              title={i18n.t('admin.markRefundedTitle', {
                amount: money(b.priceCents, i18n.locale),
              })}
              text={i18n.t('admin.markRefundedText', { name: b.bookerName })}
            />
          {/if}
          {#if cancellableByVenue(b)}
            <ConfirmButton
              action="cancel"
              values={{ id: b.id }}
              label={i18n.t('booking.cancel')}
              title={i18n.t('admin.cancelBooking', { what })}
              text={i18n.t('admin.cancelBookingText')}
              reason
              danger
            />
          {/if}
        </div>
      </li>
    {/each}
  </ul>
  <Pager {...data.query} nextOffset={data.list.nextOffset} />
{/if}
