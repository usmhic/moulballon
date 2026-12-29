<script lang="ts">
  import type { PageProps } from './$types';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import VenueStatus from '#lib/components/VenueStatus.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
</script>

<PageHead title={i18n.t('owner.venues')}>
  <a href="/owner/venues/new" class="btn-primary">
    <Icon name="plus" size={18} />{i18n.t('owner.addVenue')}
  </a>
</PageHead>

<div class="mt-5">
  {#if data.venues.length === 0}
    <EmptyState
      icon="building"
      title={i18n.t('owner.noVenues')}
      text={i18n.t('owner.noVenuesText')}
    />
  {:else}
    <ul class="card divide-y divide-line overflow-hidden">
      {#each data.venues as v (v.id)}
        <li>
          <a href="/owner/venues/{v.id}" class="flex items-center gap-3 p-4 hover:bg-surface">
            <span class="min-w-0 flex-1">
              <span class="block truncate font-semibold">{v.name}</span>
              <span class="block truncate text-sm text-muted">{v.address}</span>
            </span>
            <VenueStatus status={v.status} />
            <Icon name="chevron" size={18} class="flip-rtl text-muted" />
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</div>
