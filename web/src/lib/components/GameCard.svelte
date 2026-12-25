<script lang="ts">
  import type { Game } from '#lib/api/types.js';
  import { dateTime, km, money } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';
  import Icon from './Icon.svelte';
  import SpotsBar from './SpotsBar.svelte';

  let { game, level = 3 }: { game: Game; level?: 2 | 3 } = $props();
  const i18n = useI18n();
</script>

<a
  href="/games/{game.id}"
  class="card flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lg"
>
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <p class="text-xs font-semibold tracking-wide text-pitch-700 uppercase">
        {dateTime(game.startsAt, i18n.locale)}
      </p>
      <svelte:element this={`h${level}`} class="mt-0.5 truncate font-semibold">
        {game.title}
      </svelte:element>
    </div>
    {#if game.myStatus}
      <span class="chip shrink-0">{i18n.t(`participant.${game.myStatus}`)}</span>
    {:else if game.status !== 'open'}
      <span class="chip shrink-0 bg-red-50 text-red-700">
        {i18n.t(`gameStatus.${game.status}`)}
      </span>
    {/if}
  </div>
  <p class="flex items-center gap-1.5 text-sm text-muted">
    <Icon name="pin" size={16} />
    <span class="truncate">{game.venueName ?? game.locationName}</span>
    {#if game.distanceKm != null}<span class="shrink-0">
        · {km(game.distanceKm, i18n.locale)}
      </span>{/if}
  </p>
  <div class="flex flex-wrap gap-1.5">
    <span class="chip">{game.format}</span>
    <span class="chip bg-surface text-ink">{i18n.t(`skill.${game.skillLevel}`)}</span>
    {#if game.groupName}<span class="chip bg-surface text-ink">{game.groupName}</span>{/if}
    <span class="chip bg-surface text-ink">
      {game.pricePerPlayerCents > 0
        ? money(game.pricePerPlayerCents, i18n.locale)
        : i18n.t('common.free')}
    </span>
  </div>
  <SpotsBar count={game.playersCount} max={game.maxPlayers} waitlist={game.waitlistCount} />
</a>
