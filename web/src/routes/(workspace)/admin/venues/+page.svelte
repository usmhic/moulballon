<script lang="ts">
  import type { PageProps } from './$types';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import VenueStatus from '#lib/components/VenueStatus.svelte';
  import ConfirmButton from '#lib/components/workspace/ConfirmButton.svelte';
  import Filters from '#lib/components/workspace/Filters.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Pager from '#lib/components/workspace/Pager.svelte';
  import { shortDate } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
</script>

<PageHead title={i18n.t('admin.venues')} />
<Filters
  search={i18n.t('admin.searchVenues')}
  choices={[
    {
      name: 'status',
      label: i18n.t('owner.status'),
      options: data.statuses.map((s) => ({ value: s, label: i18n.t(`venueStatus.${s}`) })),
    },
  ]}
/>

{#if data.list.items.length === 0}
  <div class="mt-4"><EmptyState icon="building" title={i18n.t('workspace.noMatch')} /></div>
{:else}
  <ul class="card mt-4 divide-y divide-line">
    {#each data.list.items as v (v.id)}
      <li class="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
        <div class="min-w-0 basis-80 grow">
          <p class="flex flex-wrap items-center gap-2">
            <a href="/venues/{v.id}" class="font-semibold hover:underline">{v.name}</a>
            <VenueStatus status={v.status} />
          </p>
          <p class="text-sm text-muted">{v.address}</p>
          <p class="text-sm break-words text-muted">
            {v.ownerName} · <bdi>{v.ownerEmail}</bdi>
          </p>
          <p class="mt-0.5 text-xs text-muted">
            {[
              i18n.t('admin.pitchCount', { n: v.pitches }),
              i18n.t('admin.upcomingCount', { n: v.upcomingBookings }),
              i18n.t('admin.since', { date: shortDate(v.createdAt, i18n.locale) }),
            ].join(' · ')}
          </p>
        </div>
        <div class="-mx-3 flex flex-wrap sm:mx-0">
          <a href="/owner/venues/{v.id}" class="btn-ghost px-3">{i18n.t('common.edit')}</a>
          {#if v.status === 'suspended'}
            <ConfirmButton
              action="status"
              values={{ id: v.id, status: 'published' }}
              label={i18n.t('admin.restore')}
              title={i18n.t('admin.restoreVenue', { name: v.name })}
              text={i18n.t('admin.restoreVenueText')}
            />
          {:else}
            {#if v.status === 'draft'}
              <ConfirmButton
                action="status"
                values={{ id: v.id, status: 'published' }}
                label={i18n.t('owner.venue.publish')}
                title={i18n.t('admin.publishVenue', { name: v.name })}
                text={i18n.t('admin.restoreVenueText')}
              />
            {/if}
            <ConfirmButton
              action="status"
              values={{ id: v.id, status: 'suspended' }}
              label={i18n.t('admin.suspend')}
              title={i18n.t('admin.suspendVenue', { name: v.name })}
              text={i18n.t('admin.suspendVenueText')}
              danger
            />
          {/if}
        </div>
      </li>
    {/each}
  </ul>
  <Pager {...data.query} nextOffset={data.list.nextOffset} />
{/if}
