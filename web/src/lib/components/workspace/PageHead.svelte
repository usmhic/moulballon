<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let {
    title,
    text = '',
    children,
  }: { title: string; text?: string; children?: Snippet } = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{title} · {i18n.t('app.name')}</title></svelte:head>

<header class="flex flex-wrap items-end justify-between gap-3">
  <div class="min-w-0">
    <h1 class="h1">{title}</h1>
    {#if text}<p class="mt-1 text-sm text-muted">{text}</p>{/if}
  </div>
  {#if children}
    <div class="flex w-full flex-wrap gap-2 *:grow sm:w-auto sm:*:grow-0">{@render children()}</div>
  {/if}
</header>
