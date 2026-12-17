<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon, { type IconName } from './Icon.svelte';

  let {
    icon = 'ball',
    title,
    text = '',
    children,
  }: { icon?: IconName; title: string; text?: string; children?: Snippet } = $props();
</script>

<div class="card flex flex-col items-center gap-3 px-6 py-10 text-center">
  <span class="flex h-12 w-12 items-center justify-center rounded-full bg-pitch-50 text-pitch-700">
    <Icon name={icon} size={24} />
  </span>
  <p class="font-semibold">{title}</p>
  {#if text}<p class="max-w-sm text-sm text-muted">{text}</p>{/if}
  {#if children}<div class="mt-1">{@render children()}</div>{/if}
</div>
