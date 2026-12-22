<script lang="ts">
  import { useI18n } from '#lib/i18n/index.js';

  let { count, max, waitlist = 0 }: { count: number; max: number; waitlist?: number } = $props();
  const i18n = useI18n();
  const left = $derived(Math.max(0, max - count));
  const pct = $derived(Math.min(100, Math.round((count / Math.max(1, max)) * 100)));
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
  <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
    <div
      class="h-full rounded-full {left > 0 ? 'bg-pitch-500' : 'bg-sun-400'}"
      style="width:{pct}%"
    ></div>
  </div>
</div>
