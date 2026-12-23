<script lang="ts">
  import { useI18n } from '#lib/i18n/index.js';

  let { count, max, waitlist = 0 }: { count: number; max: number; waitlist?: number } = $props();
  const i18n = useI18n();
  const left = $derived(Math.max(0, max - count));
</script>

<div>
  <div class="flex items-center justify-between text-xs font-medium">
    <span class="text-muted">{i18n.t('game.playersOf', { count, max })}</span>
    {#if left > 0}
      <span class="text-pitch-700">{i18n.t('game.spotsLeft', { n: left })}</span>
    {:else}
      <span class="text-sun-700">
        {waitlist > 0 ? i18n.t('game.waitlistCount', { n: waitlist }) : i18n.t('game.full')}
      </span>
    {/if}
  </div>
  <!-- One segment per player. The first free one is orange, like the free panel in the logo. -->
  <div class="mt-1.5 flex h-1.5 gap-0.5" aria-hidden="true">
    {#each { length: max }, i (i)}
      <span
        class="flex-1 rounded-full {i < count
          ? left > 0
            ? 'bg-pitch-600'
            : 'bg-sun-400'
          : i === count
            ? 'bg-bib-400'
            : 'bg-line'}"
      ></span>
    {/each}
  </div>
</div>
