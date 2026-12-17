<script lang="ts">
  import type { Player } from '#lib/api/types.js';
  import { useI18n } from '#lib/i18n/index.js';
  import Avatar from './Avatar.svelte';

  let { player, href = `/players/${player.id}` }: { player: Player; href?: string } = $props();
  const i18n = useI18n();
</script>

<a {href} class="card flex items-center gap-3 p-3 transition hover:shadow-lg">
  <Avatar name={player.displayName} url={player.avatarUrl} size={44} />
  <div class="min-w-0">
    <p class="truncate font-semibold">{player.displayName}</p>
    <p class="truncate text-sm text-muted">
      {[
        i18n.t(`skill.${player.skillLevel}`),
        ...player.positions.map((pos) => i18n.t(`position.${pos}`)),
      ].join(' · ')}
    </p>
  </div>
</a>
