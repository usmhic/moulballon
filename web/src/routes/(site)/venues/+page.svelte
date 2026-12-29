<script lang="ts">
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import LocateButton from '#lib/components/LocateButton.svelte';
  import MapView from '#lib/components/MapView.svelte';
  import VenueCard from '#lib/components/VenueCard.svelte';
  import { cityName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const q = $derived(page.url.searchParams);
  const toggleView = $derived.by(() => {
    const u = new URL(page.url.href);
    if (data.view === 'map') u.searchParams.delete('view');
    else u.searchParams.set('view', 'map');
    return u.pathname + u.search;
  });
  const nextHref = $derived.by(() => {
    if (data.page.nextOffset == null) return null;
    const u = new URL(page.url.href);
    u.searchParams.set('offset', String(data.page.nextOffset));
    return u.pathname + u.search;
  });
</script>

<svelte:head><title>{i18n.t('venues.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <h1 class="h1">{i18n.t('venues.title')}</h1>
  <p class="mt-1 text-muted">{i18n.t('venues.subtitle')}</p>

  <form method="GET" class="mt-5 flex flex-col gap-2" data-sveltekit-keepfocus>
    {#if q.get('lat')}<input type="hidden" name="lat" value={q.get('lat')} /><input
        type="hidden"
        name="lng"
        value={q.get('lng')}
      />{/if}
    <input type="hidden" name="view" value={data.view} />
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
          placeholder={i18n.t('venues.searchPlaceholder')}
          aria-label={i18n.t('common.search')}
        />
      </div>
      <button class="btn-primary">{i18n.t('common.search')}</button>
    </div>
    <div class="grid grid-cols-2 items-start gap-2 sm:flex sm:*:w-auto">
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
      <select
        name="format"
        class="input"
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
      <LocateButton />
      <a href={toggleView} class="btn-secondary sm:ms-auto">
        <Icon name={data.view === 'map' ? 'list' : 'map'} size={18} />{i18n.t(
          data.view === 'map' ? 'common.list' : 'common.map',
        )}
      </a>
    </div>
  </form>

  <div class="mt-6">
    {#if data.page.items.length === 0}
      <EmptyState icon="pitch" title={i18n.t('venues.empty')} text={i18n.t('venues.emptyText')} />
    {:else if data.view === 'map'}
      <MapView
        styleUrl={page.data.mapStyle}
        class="h-[65vh]"
        markers={data.page.items.map((v) => ({
          lat: v.lat,
          lng: v.lng,
          title: v.name,
          href: `/venues/${v.id}`,
        }))}
      />
    {:else}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.page.items as venue (venue.id)}<VenueCard {venue} level={2} />{/each}
      </div>
      {#if nextHref}<div class="mt-6 flex justify-center">
          <a href={nextHref} class="btn-secondary">{i18n.t('common.loadMore')}</a>
        </div>{/if}
    {/if}
  </div>
</div>
