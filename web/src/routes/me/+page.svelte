<script lang="ts">
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import Avatar from '#lib/components/Avatar.svelte';
  import BookingRow from '#lib/components/BookingRow.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import GameCard from '#lib/components/GameCard.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const user = $derived(page.data.user!);
  const profileGaps = $derived(user.positions.length === 0 || !user.bio || !user.avatarUrl);
</script>

<svelte:head><title>{i18n.t('me.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <section class="card flex flex-wrap items-center gap-4 p-5">
    <Avatar name={user.displayName} url={user.avatarUrl} size={64} />
    <div class="min-w-0 flex-1">
      <h1 class="h1 truncate">{i18n.t('me.hello', { name: user.displayName.split(' ')[0] })}</h1>
      <p class="text-sm text-muted">
        {[
          i18n.t(`skill.${user.skillLevel}`),
          ...user.positions.map((pos: string) => i18n.t(`position.${pos}`)),
        ].join(' · ')}
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <a href="/players/{user.id}" class="btn-secondary">
        <Icon name="user" size={18} />{i18n.t('me.publicProfile')}
      </a>
      <a href="/settings" class="btn-secondary">
        <Icon name="settings" size={18} />{i18n.t('nav.settings')}
      </a>
      <form method="POST" action="/logout">
        <button type="submit" class="btn-ghost">
          <Icon name="logout" size={18} />{i18n.t('nav.logout')}
        </button>
      </form>
    </div>
    {#if data.profile}
      <dl class="grid w-full grid-cols-3 gap-3 text-center">
        <div class="rounded-xl bg-surface p-3">
          <dd class="text-xl font-bold">{data.profile.gamesPlayed}</dd>
          <dt class="text-xs text-muted">{i18n.t('player.games')}</dt>
        </div>
        <div class="rounded-xl bg-surface p-3">
          <dd class="text-xl font-bold">{data.profile.connectionsCount}</dd>
          <dt class="text-xs text-muted">{i18n.t('connections.title')}</dt>
        </div>
        <div class="rounded-xl bg-surface p-3">
          <dd class="text-xl font-bold">
            {data.profile.endorsements.reduce((n, e) => n + e.count, 0)}
          </dd>
          <dt class="text-xs text-muted">{i18n.t('player.endorsements')}</dt>
        </div>
      </dl>
    {/if}
  </section>

  {#if profileGaps}
    <a
      href="/settings"
      class="mt-4 flex items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
    >
      <Icon name="info" size={20} /><span class="flex-1">{i18n.t('me.completeProfile')}</span><Icon
        name="chevron"
        size={18}
        class="flip-rtl"
      />
    </a>
  {/if}
  {#if data.pendingConnections}
    <a
      href="/connections"
      class="mt-4 flex items-center gap-3 rounded-xl bg-pitch-50 p-4 text-sm text-pitch-900"
    >
      <Icon name="users" size={20} /><span class="flex-1">
        {i18n.t('me.pendingConnections', { n: data.pendingConnections })}
      </span><Icon name="chevron" size={18} class="flip-rtl" />
    </a>
  {/if}

  <section class="mt-8">
    <div class="flex items-center justify-between">
      <h2 class="h2">{i18n.t('me.myGames')}</h2>
      <a href="/games/new" class="btn-ghost">
        <Icon name="plus" size={18} />{i18n.t('nav.newGame')}
      </a>
    </div>
    <div class="mt-3">
      {#if data.games.length === 0}
        <EmptyState icon="ball" title={i18n.t('me.noGames')} text={i18n.t('me.noGamesText')}>
          <a href="/games" class="btn-primary">{i18n.t('home.findGame')}</a>
        </EmptyState>
      {:else}
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {#each data.games as game (game.id)}<GameCard {game} />{/each}
        </div>
      {/if}
    </div>
  </section>

  <div class="mt-8 grid gap-8 lg:grid-cols-2">
    <section>
      <div class="flex items-center justify-between">
        <h2 class="h2">{i18n.t('bookings.title')}</h2>
        <a href="/bookings" class="btn-ghost">{i18n.t('common.seeAll')}</a>
      </div>
      <div class="mt-3 flex flex-col gap-3">
        {#if data.bookings.length === 0}
          <EmptyState icon="calendar" title={i18n.t('bookings.empty')}>
            <a href="/venues" class="btn-secondary">{i18n.t('bookings.findVenue')}</a>
          </EmptyState>
        {:else}
          {#each data.bookings as b (b.id)}<BookingRow booking={b} href="/bookings/{b.id}" />{/each}
        {/if}
      </div>
    </section>
    <section>
      <div class="flex items-center justify-between">
        <h2 class="h2">{i18n.t('groups.title')}</h2>
        <a href="/groups" class="btn-ghost">{i18n.t('common.seeAll')}</a>
      </div>
      <div class="mt-3">
        {#if data.groups.length === 0}
          <EmptyState icon="group" title={i18n.t('groups.empty')}>
            <a href="/groups/new" class="btn-secondary">{i18n.t('groups.create')}</a>
          </EmptyState>
        {:else}
          <ul class="card divide-y divide-line">
            {#each data.groups.slice(0, 5) as g (g.id)}
              <li>
                <a
                  href="/groups/{g.id}"
                  class="flex items-center justify-between gap-3 p-4 hover:bg-surface"
                >
                  <span class="truncate font-medium">{g.name}</span><span
                    class="text-sm text-muted"
                  >
                    {i18n.t('groups.members', { n: g.membersCount })}
                  </span>
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </section>
  </div>
</div>
