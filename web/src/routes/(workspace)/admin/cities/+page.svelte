<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import { cityName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
</script>

<PageHead title={i18n.t('admin.cities')} text={i18n.t('admin.citiesHint')} />
<div class="mt-4 empty:hidden"><FormMessage {form} /></div>

<ul class="card mt-4 divide-y divide-line">
  {#each data.cities as c (c.id)}
    <li class="flex items-center gap-3 py-2 ps-4 pe-2">
      <div class="min-w-0 flex-1 {c.active ? '' : 'text-muted'}">
        <p class="font-semibold">{cityName(c, i18n.locale)}</p>
        <p class="text-xs text-muted">
          {[
            c.regionName,
            i18n.t('owner.stat.venues', { n: c.venues }),
            i18n.t('admin.playerCount', { n: c.players }),
          ].join(' · ')}
        </p>
      </div>
      {#if c.active}<span class="chip">{i18n.t('admin.open')}</span>{/if}
      <form method="POST" use:enhance>
        <input type="hidden" name="id" value={c.id} />
        <button name="active" value={c.active ? '0' : '1'} class="btn-ghost px-3">
          {i18n.t(c.active ? 'admin.deactivate' : 'admin.activate')}
          <span class="sr-only">{cityName(c, i18n.locale)}</span>
        </button>
      </form>
    </li>
  {/each}
</ul>
