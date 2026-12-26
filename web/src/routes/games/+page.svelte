<script lang="ts">
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import GameCard from '#lib/components/GameCard.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import LocateButton from '#lib/components/LocateButton.svelte';
  import MapView from '#lib/components/MapView.svelte';
  import { cityName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const q = $derived(page.url.searchParams);
  const withParam = (key: string, value: string | null) => {
    const u = new URL(page.url.href);
    if (value === null) u.searchParams.delete(key);
    else u.searchParams.set(key, value);
    u.searchParams.delete('offset');
    return u.pathname + u.search;
  };
  const chosen = $derived(
    ['when', 'format', 'skillLevel', 'hideFull'].filter((name) => q.get(name)).length,
  );
  const nextHref = $derived.by(() => {
    if (data.page.nextOffset == null) return null;
    const u = new URL(page.url.href);
    u.searchParams.set('offset', String(data.page.nextOffset));
    return u.pathname + u.search;
  });
</script>

<svelte:head><title>{i18n.t('games.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 class="h1">{i18n.t('games.title')}</h1>
      <p class="mt-1 text-muted">{i18n.t('games.subtitle')}</p>
    </div>
    <a href="/games/new" class="btn-primary"><Icon name="plus" />{i18n.t('games.new')}</a>
  </div>

  <form method="GET" class="foldable mt-5 flex flex-col gap-2" data-sveltekit-keepfocus>
    {#if q.get('lat')}<input type="hidden" name="lat" value={q.get('lat')} /><input
        type="hidden"
        name="lng"
        value={q.get('lng')}
      />{/if}
    <input type="hidden" name="view" value={data.view} />
    <div class="filters">
      <select
        name="city"
        class="input"
        onchange={(e) => e.currentTarget.form?.requestSubmit()}
        aria-label={i18n.t('auth.city')}
      >
        <option value="all" selected={data.cityId === 'all'}>{i18n.t('common.allCities')}</option>
        {#each data.cities as c (c.id)}
          <option value={c.id} selected={data.cityId === c.id}>{cityName(c, i18n.locale)}</option>
        {/each}
      </select>
      <!-- On phones the other filters fold away behind this. A checkbox, so it works without JavaScript. -->
      <label
        class="btn-secondary cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pitch-600 sm:hidden"
      >
        <input type="checkbox" class="more-filters sr-only" checked={chosen > 0} />
        <Icon name="filter" size={18} />{i18n.t('games.filter.more')}
        {#if chosen}<span class="chip bg-pitch-700 px-2 py-0.5 text-white">{chosen}</span>{/if}
      </label>
      <select
        name="when"
        class="folds input"
        onchange={(e) => e.currentTarget.form?.requestSubmit()}
        aria-label={i18n.t('games.filter.when')}
      >
        <option value="">{i18n.t('games.filter.anyDay')}</option>
        <option value="today" selected={q.get('when') === 'today'}>{i18n.t('common.today')}</option>
        <option value="tomorrow" selected={q.get('when') === 'tomorrow'}>
          {i18n.t('common.tomorrow')}
        </option>
        <option value="week" selected={q.get('when') === 'week'}>
          {i18n.t('games.filter.week')}
        </option>
      </select>
      <select
        name="format"
        class="folds input"
        onchange={(e) => e.currentTarget.form?.requestSubmit()}
        aria-label={i18n.t('game.format')}
      >
        <option value="">{i18n.t('games.filter.anyFormat')}</option>
        {#each ['5v5', '6v6', '7v7', '8v8', '11v11'] as f (f)}<option
            value={f}
            selected={q.get('format') === f}
          >
            {f}
          </option>{/each}
      </select>
      <select
        name="skillLevel"
        class="folds input"
        onchange={(e) => e.currentTarget.form?.requestSubmit()}
        aria-label={i18n.t('game.level')}
      >
        <option value="">{i18n.t('games.filter.anyLevel')}</option>
        {#each ['beginner', 'intermediate', 'advanced', 'competitive'] as l (l)}
          <option value={l} selected={q.get('skillLevel') === l}>{i18n.t(`skill.${l}`)}</option>
        {/each}
      </select>
    </div>
    <div class="grid grid-cols-2 items-start gap-2 sm:flex">
      <label class="folds check col-span-full">
        <input
          type="checkbox"
          name="hideFull"
          value="true"
          checked={q.get('hideFull') === 'true'}
          onchange={(e) => e.currentTarget.form?.requestSubmit()}
        />
        {i18n.t('games.filter.hideFull')}
      </label>
      <noscript><button class="btn-secondary">{i18n.t('common.filter')}</button></noscript>
      <LocateButton />
      <a
        href={withParam('view', data.view === 'map' ? null : 'map')}
        class="btn-secondary sm:ms-auto"
      >
        <Icon name={data.view === 'map' ? 'list' : 'map'} size={18} />{i18n.t(
          data.view === 'map' ? 'common.list' : 'common.map',
        )}
      </a>
    </div>
  </form>

  <div class="mt-6">
    {#if data.page.items.length === 0}
      <EmptyState title={i18n.t('games.empty')} text={i18n.t('games.emptyText')}>
        <a href="/games/new" class="btn-primary"><Icon name="plus" />{i18n.t('games.new')}</a>
      </EmptyState>
    {:else if data.view === 'map'}
      <MapView
        styleUrl={page.data.mapStyle}
        class="h-[65vh]"
        markers={data.page.items.map((g) => ({
          lat: g.lat,
          lng: g.lng,
          title: g.title,
          href: `/games/${g.id}`,
        }))}
      />
    {:else}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.page.items as game (game.id)}<GameCard {game} level={2} />{/each}
      </div>
      {#if nextHref}
        <div class="mt-6 flex justify-center">
          <a href={nextHref} class="btn-secondary">{i18n.t('common.loadMore')}</a>
        </div>
      {/if}
    {/if}
  </div>
</div>
