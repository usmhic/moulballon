<script lang="ts">
  import { avatarColour, initials } from '#lib/format.js';

  let {
    name,
    url = null,
    size = 40,
  }: { name: string; url?: string | null; size?: number } = $props();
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
    style="width:{size}px;height:{size}px;font-size:{Math.round(
      size * 0.38,
    )}px;background:{avatarColour(name)}"
  >
    {initials(name)}
  </span>
{/if}
