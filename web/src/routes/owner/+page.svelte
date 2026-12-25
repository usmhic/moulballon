<script lang="ts">
  import type { PageProps } from './$types';
  import BookingRow from '#lib/components/BookingRow.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { money } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const s = $derived(data.summary);
  const tone = {
    draft: 'bg-slate-100 text-slate-700',
    published: 'bg-pitch-100 text-pitch-800',
    suspended: 'bg-red-50 text-red-700',
  } as const;
</script>

<svelte:head><title>{i18n.t('owner.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 class="h1">{i18n.t('owner.title')}</h1>
      <p class="mt-1 text-muted">{i18n.t('owner.subtitle')}</p>
    </div>
    <div class="flex w-full flex-wrap gap-2 *:grow sm:w-auto sm:*:grow-0">
      <a href="/owner/bookings" class="btn-secondary">
        <Icon name="calendar" size={18} />{i18n.t('owner.bookings')}
      </a>
      <a href="/owner/venues/new" class="btn-primary">
        <Icon name="plus" size={18} />{i18n.t('owner.addVenue')}
      </a>
    </div>
  </div>

  <dl class="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
    <div class="card p-4">
      <dt class="text-sm text-muted">{i18n.t('owner.stat.upcoming')}</dt>
      <dd class="font-display tabular mt-1 text-xl font-extrabold sm:text-2xl">
        {s.upcomingBookings}
      </dd>
    </div>
    <div class="card p-4">
      <dt class="text-sm text-muted">{i18n.t('owner.stat.month')}</dt>
      <dd class="font-display tabular mt-1 text-xl font-extrabold sm:text-2xl">
        {s.bookingsThisMonth}
      </dd>
    </div>
    <div class="card p-4">
      <dt class="text-sm text-muted">{i18n.t('owner.stat.revenue')}</dt>
      <dd class="font-display tabular mt-1 text-xl font-extrabold sm:text-2xl">
        {money(s.revenueThisMonthCents, i18n.locale)}
      </dd>
    </div>
    <div class="card p-4">
      <dt class="text-sm text-muted">{i18n.t('owner.stat.pitches')}</dt>
      <dd class="font-display tabular mt-1 text-xl font-extrabold sm:text-2xl">
        {s.pitches}
        <span class="block text-sm font-medium text-muted">
          {i18n.t('owner.stat.venues', { n: s.venues })}
        </span>
      </dd>
    </div>
  </dl>

  <div class="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
    <section>
      <h2 class="h2">{i18n.t('owner.venues')}</h2>
      <div class="mt-3">
        {#if data.venues.length === 0}
          <EmptyState
            icon="building"
            title={i18n.t('owner.noVenues')}
            text={i18n.t('owner.noVenuesText')}
          >
            <a href="/owner/venues/new" class="btn-primary">{i18n.t('owner.addVenue')}</a>
          </EmptyState>
        {:else}
          <ul class="card divide-y divide-line">
            {#each data.venues as v (v.id)}
              <li>
                <a href="/owner/venues/{v.id}" class="flex items-center gap-3 p-4 hover:bg-surface">
                  <span class="min-w-0 flex-1">
                    <span class="block truncate font-semibold">{v.name}</span>
                    <span class="block truncate text-sm text-muted">{v.address}</span>
                  </span>
                  <span class="chip {tone[v.status]}">{i18n.t(`venueStatus.${v.status}`)}</span>
                  <Icon name="chevron" size={18} class="flip-rtl text-muted" />
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </section>
    <section>
      <div class="flex items-center justify-between">
        <h2 class="h2">{i18n.t('owner.nextBookings')}</h2>
        <a href="/owner/bookings" class="btn-ghost">{i18n.t('common.seeAll')}</a>
      </div>
      <div class="mt-3 flex flex-col gap-3">
        {#if data.bookings.length === 0}
          <EmptyState icon="calendar" title={i18n.t('owner.noBookings')} />
        {:else}
          {#each data.bookings as b (b.id)}<BookingRow
              booking={b}
              href="/bookings/{b.id}"
              showBooker
            />{/each}
        {/if}
      </div>
    </section>
  </div>
</div>
