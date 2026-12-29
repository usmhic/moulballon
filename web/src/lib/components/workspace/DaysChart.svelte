<!-- Bookings per day as columns. Pointing at a day reads it out, and the table holds every number. -->
<script lang="ts">
  import type { AdminDay } from '#lib/api/types.js';
  import { intl, money } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';
  import { niceCeiling } from '#lib/scale.js';

  let { days }: { days: AdminDay[] } = $props();
  const i18n = useI18n();
  const id = $props.id();
  let pointed = $state<number | null>(null);
  const top = $derived(niceCeiling(Math.max(0, ...days.map((d) => d.bookings))));
  const day = $derived(pointed === null ? null : days[pointed]);
  const count = (d: AdminDay) => i18n.t('admin.bookingCount', { n: d.bookings });
  // The days have no time: read them as UTC so that no time zone moves them.
  const date = (d: AdminDay, month: 'short' | 'long') =>
    new Intl.DateTimeFormat(intl(i18n.locale), { day: 'numeric', month, timeZone: 'UTC' }).format(
      new Date(d.day),
    );
</script>

<section class="card p-4 sm:p-5" aria-labelledby={id}>
  <div class="mb-4 flex min-h-12 flex-wrap items-start justify-between gap-x-4 gap-y-1">
    <h2 {id} class="h2">{i18n.t('admin.perDay')}</h2>
    <p class="text-sm text-muted" aria-hidden="true">
      {#if day}
        <strong class="text-base text-ink">{count(day)}</strong>
        · {money(day.valueCents, i18n.locale)} · {date(day, 'long')}
      {/if}
    </p>
  </div>
  <div class="flex gap-2" aria-hidden="true" onpointerleave={() => (pointed = null)}>
    <div class="tabular flex h-44 flex-col justify-between text-end text-xs text-muted">
      {#each [top, top / 2, 0] as value (value)}<span class="-my-2">{value}</span>{/each}
    </div>
    <div class="min-w-0 flex-1">
      <div class="relative h-44">
        <div class="absolute inset-x-0 top-0 border-t border-line"></div>
        <div class="absolute inset-x-0 top-1/2 border-t border-line"></div>
        <div class="absolute inset-0 flex border-b border-muted/50">
          {#each days as d, i (d.day)}
            <div
              class="flex h-full flex-1 items-end justify-center px-px"
              onpointerenter={() => (pointed = i)}
            >
              <div
                class="w-full max-w-6 rounded-t bg-pitch-600 {pointed === null || pointed === i
                  ? ''
                  : 'opacity-45'}"
                style:height="{(d.bookings / top) * 100}%"
              ></div>
            </div>
          {/each}
        </div>
      </div>
      <div class="mt-2 flex justify-between text-xs text-muted">
        {#each [0, Math.floor(days.length / 2), days.length - 1] as i (i)}
          <span>{date(days[i]!, 'short')}</span>
        {/each}
      </div>
    </div>
  </div>
  <details class="mt-3 text-sm">
    <summary class="link cursor-pointer">{i18n.t('admin.asTable')}</summary>
    <table class="mt-2 w-full max-w-md">
      <thead class="text-xs text-muted">
        <tr class="*:py-1.5 *:font-medium">
          <th class="text-start">{i18n.t('booking.date')}</th>
          <th class="text-end">{i18n.t('admin.stat.bookings')}</th>
          <th class="text-end">{i18n.t('admin.value')}</th>
        </tr>
      </thead>
      <tbody class="tabular">
        {#each days as d (d.day)}
          <tr class="border-t border-line *:py-1.5">
            <td>{date(d, 'long')}</td>
            <td class="text-end">{d.bookings}</td>
            <td class="text-end">{money(d.valueCents, i18n.locale)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </details>
</section>
