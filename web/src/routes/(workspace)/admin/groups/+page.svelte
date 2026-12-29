<script lang="ts">
  import type { PageProps } from './$types';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import ConfirmButton from '#lib/components/workspace/ConfirmButton.svelte';
  import Filters from '#lib/components/workspace/Filters.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Pager from '#lib/components/workspace/Pager.svelte';
  import { shortDate } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
</script>

<PageHead title={i18n.t('nav.groups')} text={i18n.t('admin.groupsHint')} />
<Filters search={i18n.t('admin.searchGroups')} />

{#if data.list.items.length === 0}
  <div class="mt-4"><EmptyState icon="group" title={i18n.t('workspace.noMatch')} /></div>
{:else}
  <ul class="card mt-4 divide-y divide-line">
    {#each data.list.items as g (g.id)}
      <li class="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
        <div class="min-w-0 basis-80 grow">
          <p class="font-semibold">{g.name}</p>
          {#if g.description}<p class="line-clamp-2 text-sm text-muted">{g.description}</p>{/if}
          <p class="mt-0.5 text-xs text-muted">
            {[
              g.ownerName,
              i18n.t('groups.members', { n: g.membersCount }),
              i18n.t('admin.since', { date: shortDate(g.createdAt, i18n.locale) }),
            ].join(' · ')}
          </p>
        </div>
        <div class="-mx-3 sm:mx-0">
          <ConfirmButton
            action="delete"
            values={{ id: g.id }}
            label={i18n.t('groups.delete')}
            title={g.name}
            text={i18n.t('groups.deleteHint')}
            danger
          />
        </div>
      </li>
    {/each}
  </ul>
  <Pager {...data.query} nextOffset={data.list.nextOffset} />
{/if}
