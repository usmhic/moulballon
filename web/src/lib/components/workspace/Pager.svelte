<!-- How many there are, and links to the pages before and after. -->
<script lang="ts">
  import { page } from '$app/state';
  import { useI18n } from '#lib/i18n/index.js';
  import { pageAt } from '#lib/paging.js';
  import Icon from '../Icon.svelte';

  let { offset, limit, nextOffset }: { offset: number; limit: number; nextOffset?: number | null } =
    $props();
  const i18n = useI18n();
</script>

{#if offset > 0 || nextOffset != null}
  <nav class="mt-4 flex items-center justify-center gap-3" aria-label={i18n.t('workspace.pages')}>
    {#if offset > 0}
      <a class="btn-secondary" href={pageAt(page.url, offset - limit)} rel="prev">
        <Icon name="back" size={18} class="flip-rtl" />{i18n.t('workspace.previous')}
      </a>
    {/if}
    <span class="text-sm text-muted">
      {i18n.t('workspace.page', { n: Math.floor(offset / limit) + 1 })}
    </span>
    {#if nextOffset != null}
      <a class="btn-secondary" href={pageAt(page.url, nextOffset)} rel="next">
        {i18n.t('workspace.next')}<Icon name="chevron" size={18} class="flip-rtl" />
      </a>
    {/if}
  </nav>
{/if}
