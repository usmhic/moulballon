<script lang="ts">
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import PlayerCard from '#lib/components/PlayerCard.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const q = $derived(page.url.searchParams);
  const nextHref = $derived.by(() => {
    if (data.page.nextOffset == null) return null;
    const u = new URL(page.url.href);
    u.searchParams.set('offset', String(data.page.nextOffset));
    return u.pathname + u.search;
  });
</script>

<svelte:head><title>{i18n.t('players.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 class="h1">{i18n.t('players.title')}</h1>
      <p class="mt-1 text-muted">{i18n.t('players.subtitle')}</p>
    </div>
    {#if page.data.user}<a href="/connections" class="btn-secondary">
        <Icon name="users" size={18} />{i18n.t('connections.title')}
      </a>{/if}
  </div>

  <form method="GET" class="mt-5 flex flex-col gap-2" data-sveltekit-keepfocus>
    <div class="flex gap-2">
      <div class="relative min-w-0 flex-1">
        <Icon
          name="search"
          size={18}
          class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          class="input ps-10"
          type="search"
          enterkeyhint="search"
          name="q"
          value={q.get('q') ?? ''}
          placeholder={i18n.t('players.searchPlaceholder')}
          aria-label={i18n.t('common.search')}
        />
      </div>
      <button class="btn-primary">{i18n.t('common.search')}</button>
    </div>
    <div class="grid grid-cols-2 items-start gap-2 sm:flex sm:*:w-auto">
      <select
        name="position"
        class="input"
        aria-label={i18n.t('profile.positions')}
        onchange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        <option value="">{i18n.t('players.anyPosition')}</option>
        {#each data.positions as p (p)}<option value={p} selected={q.get('position') === p}>
            {i18n.t(`position.${p}`)}
          </option>{/each}
      </select>
      <select
        name="skillLevel"
        class="input"
        aria-label={i18n.t('profile.skillLevel')}
        onchange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        <option value="">{i18n.t('games.filter.anyLevel')}</option>
        {#each data.levels as l (l)}<option value={l} selected={q.get('skillLevel') === l}>
            {i18n.t(`skill.${l}`)}
          </option>{/each}
      </select>
    </div>
  </form>

  <div class="mt-6">
    {#if data.page.items.length === 0}
      <EmptyState icon="users" title={i18n.t('players.empty')} />
    {:else}
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.page.items as player (player.id)}<PlayerCard {player} />{/each}
      </div>
      {#if nextHref}<div class="mt-6 flex justify-center">
          <a href={nextHref} class="btn-secondary">{i18n.t('common.loadMore')}</a>
        </div>{/if}
    {/if}
  </div>
</div>
