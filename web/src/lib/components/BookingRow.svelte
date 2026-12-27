<script lang="ts">
  import type { Booking } from '#lib/api/types.js';
  import { money, moroccoZone, time, weekdayOf } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';
  import BookingStatus from './BookingStatus.svelte';
  import Icon from './Icon.svelte';

  let {
    booking: b,
    href,
    showBooker = false,
  }: { booking: Booking; href?: string; showBooker?: boolean } = $props();
  const i18n = useI18n();
</script>

<svelte:element
  this={href ? 'a' : 'div'}
  {href}
  class="card grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] {href
    ? 'transition hover:shadow-lg'
    : ''}"
>
  <div
    class="flex w-14 flex-col self-start items-center rounded-xl bg-pitch-50 py-2 text-pitch-800"
  >
    <span class="text-xs font-medium uppercase">
      {new Intl.DateTimeFormat(i18n.locale, {
        month: 'short',
        timeZone: moroccoZone(b.startsAt),
      }).format(new Date(b.startsAt))}
    </span>
    <span class="text-xl font-bold">
      {new Intl.DateTimeFormat('en', { day: 'numeric', timeZone: moroccoZone(b.startsAt) }).format(
        new Date(b.startsAt),
      )}
    </span>
  </div>
  <div class="min-w-0">
    <p class="truncate font-semibold">{showBooker ? b.bookerName : b.venueName}</p>
    <p class="truncate text-sm text-muted">
      {weekdayOf(b.startsAt, i18n.locale)} · {time(b.startsAt, i18n.locale)} – {time(
        b.endsAt,
        i18n.locale,
      )}
    </p>
    <p class="text-sm text-muted">
      {showBooker ? `${b.venueName} · ` : ''}{b.pitchName} · {b.pitchFormat}
    </p>
  </div>
  <div
    class="col-start-2 flex items-center gap-3 sm:col-start-auto sm:flex-col sm:items-end sm:gap-1.5"
  >
    <BookingStatus status={b.status} />
    <span class="flex items-center gap-1 text-sm font-semibold">
      <Icon name={b.paymentMethod === 'online' ? 'card' : 'cash'} size={14} />{money(
        b.priceCents,
        i18n.locale,
      )}
    </span>
  </div>
</svelte:element>
