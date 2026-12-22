<script lang="ts">
  import { initials } from '#lib/format.js';

  let {
    name,
    url = null,
    size = 40,
  }: { name: string; url?: string | null; size?: number } = $props();
  // A small set of deep colours that sit well beside the brand green; white
  // initials on each of them pass WCAG AA.
  const colours = [
    '#0f7648',
    '#0e7490',
    '#4338ca',
    '#be123c',
    '#b45309',
    '#115e59',
    '#6d28d9',
    '#334155',
  ];
  const colour = $derived(
    colours[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % colours.length],
  );
</script>

{#if url}
  <img
    src={url}
    alt=""
    width={size}
    height={size}
    class="shrink-0 rounded-full object-cover"
    style="width:{size}px;height:{size}px"
    loading="lazy"
  />
{:else}
  <span
    aria-hidden="true"
    class="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
    style="width:{size}px;height:{size}px;font-size:{Math.round(size * 0.38)}px;background:{colour}"
  >
    {initials(name)}
  </span>
{/if}
