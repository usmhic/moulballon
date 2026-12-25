<script lang="ts">
  import type { Venue } from '#lib/api/types.js';
  import { km, money } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';
  import Icon from './Icon.svelte';
  import PitchArt from './PitchArt.svelte';

  let {
    venue,
    href = `/venues/${venue.id}`,
    level = 3,
  }: { venue: Venue; href?: string; level?: 2 | 3 } = $props();
  const i18n = useI18n();
</script>

<a
  {href}
  class="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg"
>
  <!-- Without a photo the picture is only decoration, so phones get a shorter one. -->
  <div
    class="relative bg-gradient-to-br from-pitch-600 to-pitch-900 {venue.coverPhotoUrl
      ? 'aspect-[16/9]'
      : 'h-24 sm:aspect-[16/9] sm:h-auto'}"
  >
    {#if venue.coverPhotoUrl}
      <img src={venue.coverPhotoUrl} alt="" class="h-full w-full object-cover" loading="lazy" />
    {:else}
      <PitchArt class="absolute inset-0 text-white/30" />
    {/if}
    {#if venue.distanceKm != null}
      <span
        class="absolute end-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white"
      >
        {km(venue.distanceKm, i18n.locale)}
      </span>
    {/if}
    {#if venue.status !== 'published'}
      <span
        class="absolute start-2 top-2 rounded-full bg-sun-400 px-2 py-0.5 text-xs font-semibold text-ink"
      >
        {i18n.t(`venueStatus.${venue.status}`)}
      </span>
    {/if}
  </div>
  <div class="flex flex-1 flex-col gap-2 p-4">
    <svelte:element this={`h${level}`} class="font-semibold group-hover:text-pitch-800">
      {venue.name}
    </svelte:element>
    <p class="flex items-start gap-1.5 text-sm text-muted">
      <Icon name="pin" size={16} class="mt-0.5" />{venue.address}
    </p>
    <div class="mt-auto flex items-center justify-between gap-2 pt-1">
      <div class="flex flex-wrap gap-1">
        {#each venue.formats as f (f)}<span class="chip">{f}</span>{/each}
      </div>
      {#if venue.minPriceCents != null}
        <span class="text-sm font-semibold whitespace-nowrap">
          {i18n.t('venue.fromPrice', { price: money(venue.minPriceCents, i18n.locale) })}
        </span>
      {/if}
    </div>
  </div>
</a>
