<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { actionUrl } from '#lib/actions.js';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon, { type IconName } from '#lib/components/Icon.svelte';
  import { dateTime } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';
  import { notificationHref, notificationParams } from '#lib/notifications.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const icon = (kind: string): IconName =>
    kind.startsWith('booking')
      ? 'calendar'
      : kind.startsWith('group')
        ? 'group'
        : kind.startsWith('connection')
          ? 'users'
          : kind.startsWith('endorsement')
            ? 'thumb'
            : 'ball';
  const message = (n: (typeof data.page.items)[number]) => {
    const p = notificationParams(n);
    if (typeof n.data.startsAt === 'string') p.when = dateTime(n.data.startsAt, i18n.locale);
    if (p.skill) p.skill = i18n.t(`endorse.${p.skill}`);
    return i18n.t(`notification.${n.kind}`, p);
  };
  const unread = $derived(data.page.items.some((n) => !n.readAt));
</script>

<svelte:head><title>{i18n.t('notifications.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-2xl">
  <div class="flex items-center justify-between gap-3">
    <h1 class="h1">{i18n.t('notifications.title')}</h1>
    {#if unread}
      <form method="POST" action={actionUrl(page.url, 'readAll')} use:enhance>
        <button class="btn-ghost">
          <Icon name="check" size={18} />{i18n.t('notifications.readAll')}
        </button>
      </form>
    {/if}
  </div>
  <div class="mt-6">
    {#if data.page.items.length === 0}
      <EmptyState icon="bell" title={i18n.t('notifications.empty')} />
    {:else}
      <ul class="card divide-y divide-line overflow-hidden">
        {#each data.page.items as n (n.id)}
          <li>
            <form method="POST" action={actionUrl(page.url, 'open')}>
              <input type="hidden" name="id" value={n.readAt ? '' : n.id} />
              <input type="hidden" name="href" value={notificationHref(n, page.data.user?.id)} />
              <button
                class="flex w-full items-start gap-3 p-4 text-start transition hover:bg-surface {n.readAt
                  ? ''
                  : 'bg-pitch-50/60'}"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pitch-50 text-pitch-700"
                >
                  <Icon name={icon(n.kind)} size={18} />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm {n.readAt ? '' : 'font-semibold'}">{message(n)}</span>
                  <span class="mt-0.5 block text-xs text-muted">
                    {dateTime(n.createdAt, i18n.locale)}
                  </span>
                </span>
                {#if !n.readAt}<span
                    class="mt-2 h-2 w-2 shrink-0 rounded-full bg-pitch-600"
                    aria-label={i18n.t('notifications.unread')}
                  ></span>{/if}
              </button>
            </form>
          </li>
        {/each}
      </ul>
      {#if data.page.nextOffset != null}
        <div class="mt-6 flex justify-center">
          <a class="btn-secondary" href="?offset={data.page.nextOffset}">
            {i18n.t('common.loadMore')}
          </a>
        </div>
      {/if}
    {/if}
  </div>
</div>
