<script lang="ts">
  import type { PageProps } from './$types';
  import Icon from '#lib/components/Icon.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{i18n.t('about.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-2xl">
  <h1 class="h1">{i18n.t('about.title')}</h1>
  <div class="card mt-6 flex flex-col gap-4 p-6 text-sm leading-relaxed">
    <p>{i18n.t('about.p1')}</p>
    <p>{i18n.t('about.p2')}</p>
    <p>{i18n.t('about.p3')}</p>
    <div class="flex flex-wrap gap-2 pt-2">
      {#if data.sourceUrl}<a
          class="btn-secondary"
          href={data.sourceUrl}
          rel="noopener"
          target="_blank"
        >
          <Icon name="link" size={18} />{i18n.t('about.source')}
        </a>{/if}
      <a class="btn-ghost" href="/owner/start">
        <Icon name="building" size={18} />{i18n.t('about.owners')}
      </a>
    </div>
    <p class="text-xs text-muted">{i18n.t('about.license')}</p>
  </div>
</div>
