<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { actionUrl } from '#lib/actions.js';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import { cityName, shortDate } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const stats = $derived(Object.entries(data.stats) as [keyof typeof data.stats, number][]);
</script>

<svelte:head><title>{i18n.t('admin.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <h1 class="h1">{i18n.t('admin.title')}</h1>
  <dl class="mt-6 grid grid-cols-3 gap-3 lg:grid-cols-6">
    {#each stats as [k, n] (k)}<div class="card p-4">
        <dt class="text-sm text-muted">{i18n.t(`admin.stat.${k}`)}</dt>
        <dd class="mt-1 text-2xl font-bold">{n}</dd>
      </div>{/each}
  </dl>
  <div class="mt-4"><FormMessage {form} /></div>

  <div class="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
    <section>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="h2">{i18n.t('admin.venues')}</h2>
        <nav class="flex gap-1">
          <a
            href="/admin"
            class="chip {data.status === '' ? 'bg-pitch-700 text-white' : 'bg-surface text-ink'}"
          >
            {i18n.t('common.all')}
          </a>
          {#each data.statuses as s (s)}<a
              href="?status={s}"
              class="chip {data.status === s ? 'bg-pitch-700 text-white' : 'bg-surface text-ink'}"
            >
              {i18n.t(`venueStatus.${s}`)}
            </a>{/each}
        </nav>
      </div>
      <ul class="card mt-3 divide-y divide-line">
        {#each data.venues.items as v (v.id)}
          <li class="flex flex-wrap items-center gap-3 p-4">
            <span class="min-w-0 flex-1">
              <a href="/venues/{v.id}" class="block truncate font-semibold hover:underline">
                {v.name}
              </a>
              <span class="block truncate text-sm text-muted">
                {v.address} · {shortDate(v.createdAt, i18n.locale)}
              </span>
            </span>
            <form
              method="POST"
              action={actionUrl(page.url, 'venue')}
              use:enhance
              class="flex items-center gap-2"
            >
              <input type="hidden" name="id" value={v.id} />
              <select name="status" class="input w-auto py-1.5" aria-label={i18n.t('owner.status')}>
                {#each data.statuses as s (s)}<option value={s} selected={s === v.status}>
                    {i18n.t(`venueStatus.${s}`)}
                  </option>{/each}
              </select>
              <button class="btn-secondary px-3 py-1.5">{i18n.t('common.save')}</button>
            </form>
          </li>
        {:else}
          <li class="p-4 text-sm text-muted">{i18n.t('venues.empty')}</li>
        {/each}
      </ul>
      {#if data.venues.nextOffset != null}<a
          class="btn-secondary mt-3"
          href="?status={data.status}&offset={data.venues.nextOffset}"
        >
          {i18n.t('common.loadMore')}
        </a>{/if}
    </section>
    <section>
      <h2 class="h2">{i18n.t('admin.cities')}</h2>
      <p class="mt-1 text-sm text-muted">{i18n.t('admin.citiesHint')}</p>
      <ul class="card mt-3 divide-y divide-line">
        {#each data.cities as c (c.id)}
          <li class="flex items-center justify-between gap-2 px-4 py-2.5">
            <span class="text-sm {c.active ? 'font-semibold' : 'text-muted'}">
              {cityName(c, i18n.locale)}
            </span>
            <form method="POST" action={actionUrl(page.url, 'city')} use:enhance>
              <input type="hidden" name="id" value={c.id} /><input
                type="hidden"
                name="active"
                value={c.active ? '0' : '1'}
              />
              <button class="btn-ghost px-2 py-1 text-xs">
                {i18n.t(c.active ? 'admin.deactivate' : 'admin.activate')}
              </button>
            </form>
          </li>
        {/each}
      </ul>
    </section>
  </div>
</div>
