<script lang="ts">
  import type { PageProps } from './$types';
  import BookingRow from '#lib/components/BookingRow.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import VenueSteps from '#lib/components/VenueSteps.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Stat from '#lib/components/workspace/Stat.svelte';
  import { money } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';
  import { nextVenueStep } from '#lib/venue-steps.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const s = $derived(data.summary);
  const next = $derived(nextVenueStep(data.draft));
  const nextHref = $derived(
    data.draft
      ? `/owner/venues/${data.draft.id}${next === 'publish' ? '' : `?tab=${next}`}`
      : '/owner/venues/new',
  );
  const firstName = $derived(data.user?.displayName.split(' ')[0] ?? '');
</script>

{#if data.online}
  <PageHead title={i18n.t('workspace.overview')} text={i18n.t('owner.subtitle')}>
    <a href="/owner/venues/new" class="btn-secondary">
      <Icon name="plus" size={18} />{i18n.t('owner.addVenue')}
    </a>
  </PageHead>
{:else}
  <PageHead
    title={i18n.t('owner.welcome', { name: firstName })}
    text={i18n.t('owner.welcomeText')}
  />
  <section class="card mt-6 p-4 sm:p-5" aria-label={i18n.t('owner.firstSteps')}>
    <VenueSteps venue={data.draft} />
    <a href={nextHref} class="btn-primary mt-4 w-full sm:w-auto">
      {i18n.t(data.draft ? 'owner.continue' : 'owner.addVenue')}
      <Icon name="chevron" size={18} class="flip-rtl" />
    </a>
  </section>
{/if}

{#if data.online}
  <dl class="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
    <Stat label={i18n.t('owner.stat.upcoming')} value={s.upcomingBookings} />
    <Stat label={i18n.t('owner.stat.month')} value={s.bookingsThisMonth} />
    <Stat
      label={i18n.t('owner.stat.revenue')}
      value={money(s.revenueThisMonthCents, i18n.locale)}
    />
    <Stat
      label={i18n.t('owner.stat.pitches')}
      value={s.pitches}
      note={i18n.t('owner.stat.venues', { n: s.venues })}
    />
  </dl>

  <section class="mt-8">
    <div class="flex items-center justify-between">
      <h2 class="h2">{i18n.t('owner.nextBookings')}</h2>
      <a href="/owner/bookings" class="more">{i18n.t('common.seeAll')}</a>
    </div>
    <div class="mt-3 grid gap-3 xl:grid-cols-2">
      {#each data.bookings as b (b.id)}
        <BookingRow booking={b} href="/bookings/{b.id}" showBooker />
      {:else}
        <EmptyState icon="calendar" title={i18n.t('owner.noBookings')} />
      {/each}
    </div>
  </section>
{/if}
