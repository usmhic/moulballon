<script lang="ts">
  import type { PageProps } from './$types';
  import type { AdminAction } from '#lib/api/types.js';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon, { type IconName } from '#lib/components/Icon.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Pager from '#lib/components/workspace/Pager.svelte';
  import { dateTime } from '#lib/format.js';
  import { useI18n, type MessageKey } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const icons: Record<string, IconName> = {
    user: 'user',
    venue: 'building',
    booking: 'calendar',
    game: 'ball',
    group: 'group',
    city: 'map',
  };
  /** The new role or status in the reader's language; a reason is shown as it was typed. */
  const detail = (a: AdminAction) =>
    a.action === 'user.role'
      ? i18n.t(`role.${a.detail}` as MessageKey)
      : a.action === 'venue.status'
        ? i18n.t(`venueStatus.${a.detail}` as MessageKey)
        : a.detail;
</script>

<PageHead title={i18n.t('admin.activity')} text={i18n.t('admin.activityHint')} />

{#if data.list.items.length === 0}
  <div class="mt-5"><EmptyState icon="list" title={i18n.t('admin.activityEmpty')} /></div>
{:else}
  <ol class="card mt-5 divide-y divide-line">
    {#each data.list.items as a (a.id)}
      <li class="flex items-start gap-3 p-4">
        <span
          class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-pitch-50 text-pitch-700"
        >
          <Icon name={icons[a.action.split('.')[0]!] ?? 'info'} size={18} />
        </span>
        <div class="min-w-0 text-sm">
          <p>
            <span class="font-semibold">{i18n.t(`admin.action.${a.action}`)}</span> :
            <bdi>{a.targetName}</bdi>{#if a.detail}&nbsp;· <bdi>{detail(a)}</bdi>{/if}
          </p>
          <p class="mt-0.5 text-xs text-muted">
            {a.adminName} · <time datetime={a.createdAt}>{dateTime(a.createdAt, i18n.locale)}</time>
          </p>
        </div>
      </li>
    {/each}
  </ol>
  <Pager {...data.query} nextOffset={data.list.nextOffset} />
{/if}
