<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import Avatar from '#lib/components/Avatar.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const sections = $derived([
    { key: 'incoming', list: data.incoming },
    { key: 'accepted', list: data.accepted },
    { key: 'outgoing', list: data.outgoing },
  ] as const);
</script>

<svelte:head><title>{i18n.t('connections.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-3xl">
  <h1 class="h1">{i18n.t('connections.title')}</h1>
  <p class="mt-1 text-muted">{i18n.t('connections.subtitle')}</p>
  <div class="mt-4"><FormMessage {form} /></div>

  {#if data.incoming.length + data.accepted.length + data.outgoing.length === 0}
    <div class="mt-6">
      <EmptyState
        icon="users"
        title={i18n.t('connections.empty')}
        text={i18n.t('connections.emptyText')}
      >
        <a href="/players" class="btn-primary">{i18n.t('players.title')}</a>
      </EmptyState>
    </div>
  {/if}

  {#each sections as s (s.key)}
    {#if s.list.length}
      <section class="mt-6">
        <h2 class="h2">
          {i18n.t(`connections.${s.key}`)} <span class="text-muted">({s.list.length})</span>
        </h2>
        <ul class="card mt-3 divide-y divide-line">
          {#each s.list as c (c.id)}
            <li class="flex items-center gap-3 p-3">
              <a href="/players/{c.player.id}" class="flex min-w-0 flex-1 items-center gap-3">
                <Avatar name={c.player.displayName} url={c.player.avatarUrl} size={40} />
                <span class="min-w-0">
                  <span class="block truncate font-semibold">{c.player.displayName}</span>
                  <span class="block truncate text-sm text-muted">
                    {[
                      i18n.t(`skill.${c.player.skillLevel}`),
                      ...c.player.positions.map((pos) => i18n.t(`position.${pos}`)),
                    ].join(' · ')}
                  </span>
                </span>
              </a>
              <form method="POST" use:enhance class="flex gap-2">
                <input type="hidden" name="id" value={c.id} />
                {#if s.key === 'incoming'}<button
                    formaction="?/accept"
                    class="btn-primary px-3 py-2"
                  >
                    {i18n.t('connections.accept')}
                  </button>{/if}
                <button formaction="?/remove" class="btn-ghost px-3 py-2">
                  {i18n.t(
                    s.key === 'incoming'
                      ? 'connections.decline'
                      : s.key === 'outgoing'
                        ? 'connections.withdraw'
                        : 'connections.remove',
                  )}
                </button>
              </form>
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  {/each}
</div>
