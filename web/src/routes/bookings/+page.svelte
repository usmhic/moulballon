<script lang="ts">
  import type { PageProps } from './$types';
  import BookingRow from '#lib/components/BookingRow.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{i18n.t('bookings.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-3xl">
  <h1 class="h1">{i18n.t('bookings.title')}</h1>
  <nav class="mt-4 flex gap-2" aria-label={i18n.t('bookings.title')}>
    <a
      href="/bookings"
      class="chip {data.past ? 'bg-surface text-ink' : 'bg-pitch-700 text-white'}"
      aria-current={!data.past ? 'page' : undefined}
    >
      {i18n.t('common.upcoming')}
    </a>
    <a
      href="/bookings?past=1"
      class="chip {data.past ? 'bg-pitch-700 text-white' : 'bg-surface text-ink'}"
      aria-current={data.past ? 'page' : undefined}
    >
      {i18n.t('common.past')}
    </a>
  </nav>
  <div class="mt-6">
    {#if data.page.items.length === 0}
      <EmptyState
        icon="calendar"
        title={i18n.t(data.past ? 'bookings.emptyPast' : 'bookings.empty')}
        text={i18n.t('bookings.emptyText')}
      >
        <a href="/venues" class="btn-primary">{i18n.t('bookings.findVenue')}</a>
      </EmptyState>
    {:else}
      <ul class="flex flex-col gap-3">
        {#each data.page.items as b (b.id)}<li>
            <BookingRow booking={b} href="/bookings/{b.id}" />
          </li>{/each}
      </ul>
      {#if data.page.nextOffset != null}
        <div class="mt-6 flex justify-center">
          <a
            class="btn-secondary"
            href="/bookings?{data.past ? 'past=1&' : ''}offset={data.page.nextOffset}"
          >
            {i18n.t('common.loadMore')}
          </a>
        </div>
      {/if}
    {/if}
  </div>
</div>
