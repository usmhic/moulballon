<script lang="ts">
  import type { PageProps } from './$types';
  import type { Game } from '#lib/api/types.js';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import ConfirmButton from '#lib/components/workspace/ConfirmButton.svelte';
  import Filters from '#lib/components/workspace/Filters.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Pager from '#lib/components/workspace/Pager.svelte';
  import { dateTime } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const tone: Record<Game['status'], string> = {
    open: 'bg-pitch-100 text-pitch-800',
    completed: 'bg-slate-100 text-slate-700',
    cancelled: 'bg-red-50 text-red-700',
  };
</script>

<PageHead title={i18n.t('nav.games')} />
<Filters
  search={i18n.t('admin.searchGames')}
  choices={[
    {
      name: 'status',
      label: i18n.t('owner.status'),
      options: data.statuses.map((s) => ({ value: s, label: i18n.t(`gameStatus.${s}`) })),
    },
  ]}
/>

{#if data.list.items.length === 0}
  <div class="mt-4"><EmptyState icon="ball" title={i18n.t('workspace.noMatch')} /></div>
{:else}
  <ul class="card mt-4 divide-y divide-line">
    {#each data.list.items as g (g.id)}
      <li class="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
        <div class="min-w-0 basis-80 grow">
          <p class="flex flex-wrap items-center gap-2">
            <a href="/games/{g.id}" class="font-semibold hover:underline">{g.title}</a>
            <span class="chip {tone[g.status]}">{i18n.t(`gameStatus.${g.status}`)}</span>
          </p>
          <p class="text-sm">
            {dateTime(g.startsAt, i18n.locale)} · {g.venueName ?? g.locationName}
          </p>
          <p class="mt-0.5 text-xs text-muted">
            {[
              g.organizerName,
              i18n.t('game.playersOf', { count: g.playersCount, max: g.maxPlayers }),
              g.groupName ?? i18n.t(`visibility.${g.visibility}`),
            ].join(' · ')}
          </p>
        </div>
        {#if g.status === 'open'}
          <div class="-mx-3 sm:mx-0">
            <ConfirmButton
              action="cancel"
              values={{ id: g.id }}
              label={i18n.t('game.cancel')}
              title={g.title}
              text={i18n.t('game.cancelConfirm')}
              danger
            />
          </div>
        {/if}
      </li>
    {/each}
  </ul>
  <Pager {...data.query} nextOffset={data.list.nextOffset} />
{/if}
