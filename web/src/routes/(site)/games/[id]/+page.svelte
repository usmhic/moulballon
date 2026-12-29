<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import Avatar from '#lib/components/Avatar.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import MapView from '#lib/components/MapView.svelte';
  import SpotsBar from '#lib/components/SpotsBar.svelte';
  import { longDate, money, time } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const g = $derived(data.game);
  const me = $derived(page.data.user);
  const isOrganizer = $derived(me?.id === g.organizerId);
  const isAdmin = $derived(me?.role === 'admin');
  const open = $derived(g.status === 'open' && new Date(g.startsAt) > new Date());
  const joined = $derived(g.participants.filter((p) => p.status === 'joined'));
  const waitlist = $derived(g.participants.filter((p) => p.status === 'waitlisted'));
  const invited = $derived(g.participants.filter((p) => p.status === 'invited'));
  const inviteable = $derived(
    data.connections.filter((c) => !g.participants.some((p) => p.userId === c.player.id)),
  );
  const end = $derived(new Date(new Date(g.startsAt).getTime() + g.durationMinutes * 60_000));
  let copied = $state(false);
  let busy = $state(false);

  async function share() {
    const url = page.url.origin + page.url.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: g.title, url });
      } catch {
        /* dismissed */
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }

  const submit = () => {
    busy = true;
    return async ({ update }: { update: () => Promise<void> }) => {
      await update();
      busy = false;
    };
  };
</script>

<svelte:head><title>{g.title} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <a href="/games" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('nav.games')}
  </a>
  <div
    class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr]"
  >
    <!-- On phones the panel to join comes right after the details, before the map and the players. -->
    <section class="card p-5 sm:p-6">
      <div class="flex flex-wrap items-center gap-2">
        <span class="chip">{g.format}</span>
        <span class="chip bg-surface text-ink">{i18n.t(`skill.${g.skillLevel}`)}</span>
        <span class="chip bg-surface text-ink">{i18n.t(`visibility.${g.visibility}`)}</span>
        {#if g.status !== 'open'}<span class="chip bg-red-50 text-red-700">
            {i18n.t(`gameStatus.${g.status}`)}
          </span>{/if}
      </div>
      <h1 class="h1 mt-3">{g.title}</h1>
      {#if g.groupName}<a href="/groups/{g.groupId}" class="more">
          {g.groupName}
        </a>{/if}
      <dl class="mt-5 grid gap-4 sm:grid-cols-2">
        <div class="grid gap-0.5 *:ps-8">
          <dt class="relative text-xs text-muted">
            <span class="absolute start-0 top-1.5">
              <Icon name="calendar" class="text-pitch-700" />
            </span>{i18n.t('game.when')}
          </dt>
          <dd class="font-medium">{longDate(g.startsAt, i18n.locale)}</dd>
          <dd class="text-sm text-muted">
            {time(g.startsAt, i18n.locale)} – {time(end, i18n.locale)}
          </dd>
        </div>
        <div class="grid gap-0.5 *:ps-8">
          <dt class="relative text-xs text-muted">
            <span class="absolute start-0 top-1.5">
              <Icon name="pin" class="text-pitch-700" />
            </span>{i18n.t('game.where')}
          </dt>
          <dd class="font-medium">
            {#if g.venueId}<a class="hover:underline" href="/venues/{g.venueId}">
                {g.venueName}
              </a>{:else}{g.locationName}{/if}
          </dd>
          <dd>
            <a
              class="more my-0"
              rel="noopener"
              target="_blank"
              href="https://www.openstreetmap.org/directions?to={g.lat}%2C{g.lng}"
            >
              {i18n.t('game.directions')}
            </a>
          </dd>
        </div>
        <div class="grid gap-0.5 *:ps-8">
          <dt class="relative text-xs text-muted">
            <span class="absolute start-0 top-1.5">
              <Icon name="cash" class="text-pitch-700" />
            </span>{i18n.t('game.price')}
          </dt>
          <dd class="font-medium">
            {g.pricePerPlayerCents > 0
              ? `${money(g.pricePerPlayerCents, i18n.locale)} ${i18n.t('common.perPlayer')}`
              : i18n.t('common.free')}
          </dd>
        </div>
        <div class="grid gap-0.5 *:ps-8">
          <dt class="relative text-xs text-muted">
            <span class="absolute start-0 top-1.5">
              <Icon name="user" class="text-pitch-700" />
            </span>{i18n.t('game.organizer')}
          </dt>
          <dd>
            <a class="font-medium hover:underline" href="/players/{g.organizerId}">
              {g.organizerName}
            </a>
          </dd>
        </div>
      </dl>
      {#if g.description}<p dir="auto" class="mt-5 whitespace-pre-line text-sm leading-relaxed">
          {g.description}
        </p>{/if}
    </section>

    <aside
      class="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
    >
      <div class="card flex flex-col gap-4 p-5">
        <SpotsBar count={g.playersCount} max={g.maxPlayers} waitlist={g.waitlistCount} />
        <FormMessage {form} />
        {#if g.myStatus === 'joined'}
          <p
            class="flex items-center gap-2 rounded-xl bg-pitch-50 p-3 text-sm font-medium text-pitch-800"
          >
            <Icon name="check" />{i18n.t('game.youAreIn')}
          </p>
        {:else if g.myStatus === 'waitlisted'}
          <p class="rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-800">
            {i18n.t('game.youAreWaitlisted')}
          </p>
        {:else if g.myStatus === 'invited'}
          <p class="rounded-xl bg-pitch-50 p-3 text-sm font-medium text-pitch-800">
            {i18n.t('game.youAreInvited')}
          </p>
        {/if}
        {#if open}
          {#if !me}
            <div class="thumb-bar">
              <a href="/login?next=/games/{g.id}" class="btn-primary w-full">
                {i18n.t('game.signInToJoin')}
              </a>
            </div>
          {:else if !g.myStatus || g.myStatus === 'invited'}
            <form method="POST" action="?/join" use:enhance={submit} class="thumb-bar">
              <button class="btn-primary w-full" disabled={busy}>
                {g.playersCount >= g.maxPlayers ? i18n.t('game.joinWaitlist') : i18n.t('game.join')}
              </button>
            </form>
          {:else if !isOrganizer}
            <form method="POST" action="?/leave" use:enhance={submit}>
              <button class="btn-secondary w-full" disabled={busy}>{i18n.t('game.leave')}</button>
            </form>
          {/if}
        {/if}
        <button type="button" class="btn-secondary w-full" onclick={share}>
          <Icon name="link" size={18} />{copied ? i18n.t('common.copied') : i18n.t('common.share')}
        </button>
      </div>

      {#if open && me && (g.myStatus === 'joined' || isOrganizer) && inviteable.length}
        <form method="POST" action="?/invite" use:enhance class="card flex flex-col gap-3 p-5">
          <h2 class="h2">{i18n.t('game.invite')}</h2>
          <p class="text-sm text-muted">{i18n.t('game.inviteHelp')}</p>
          {#if form && 'invited' in form && form.invited !== undefined}
            <p class="text-sm font-medium text-pitch-700">
              {i18n.t('game.invitedCount', { n: form.invited })}
            </p>
          {/if}
          <ul class="max-h-64 overflow-y-auto">
            {#each inviteable as c (c.id)}
              <li>
                <label class="flex items-center gap-3 rounded-lg p-2 hover:bg-surface">
                  <input type="checkbox" name="userId" value={c.player.id} />
                  <Avatar name={c.player.displayName} url={c.player.avatarUrl} size={28} />
                  <span class="text-sm">{c.player.displayName}</span>
                </label>
              </li>
            {/each}
          </ul>
          <button class="btn-secondary">{i18n.t('game.sendInvites')}</button>
        </form>
      {/if}

      {#if open && (isOrganizer || isAdmin)}
        <div class="card flex flex-col gap-2 p-5">
          <a href="/games/{g.id}/edit" class="btn-secondary w-full">
            <Icon name="edit" size={18} />{i18n.t('game.edit')}
          </a>
          <form
            method="POST"
            action="?/cancel"
            use:enhance={({ cancel }) => {
              if (!confirm(i18n.t('game.cancelConfirm'))) cancel();
            }}
          >
            <button class="btn w-full text-red-700 hover:bg-red-50">{i18n.t('game.cancel')}</button>
          </form>
        </div>
      {/if}
    </aside>

    <div class="flex flex-col gap-6">
      <MapView
        styleUrl={page.data.mapStyle}
        markers={[{ lat: g.lat, lng: g.lng, title: g.locationName }]}
        zoom={14}
        class="h-64"
      />

      <section class="card p-5 sm:p-6">
        <h2 class="h2">
          {i18n.t('game.participants')}
          <span class="text-muted">({joined.length}/{g.maxPlayers})</span>
        </h2>
        <ul class="mt-4 grid gap-2 sm:grid-cols-2">
          {#each joined as p (p.userId)}
            <li>
              <a
                href="/players/{p.userId}"
                class="flex items-center gap-3 rounded-xl p-2 hover:bg-surface"
              >
                <Avatar name={p.displayName} url={p.avatarUrl} size={36} />
                <span class="min-w-0">
                  <span class="block truncate text-sm font-medium">
                    {p.displayName}{p.userId === g.organizerId
                      ? ` · ${i18n.t('game.organizer')}`
                      : ''}
                  </span>
                  <span class="block truncate text-xs text-muted">
                    {[
                      i18n.t(`skill.${p.skillLevel}`),
                      ...p.positions.map((pos) => i18n.t(`position.${pos}`)),
                    ].join(' · ')}
                  </span>
                </span>
              </a>
            </li>
          {/each}
        </ul>
        {#if waitlist.length}
          <h3 class="mt-5 text-sm font-semibold text-muted">{i18n.t('game.waitlist')}</h3>
          <ul class="mt-2 flex flex-wrap gap-2">
            {#each waitlist as p (p.userId)}<li class="chip bg-surface text-ink">
                {p.displayName}
              </li>{/each}
          </ul>
        {/if}
        {#if invited.length && (isOrganizer || g.myStatus)}
          <h3 class="mt-5 text-sm font-semibold text-muted">{i18n.t('game.invitedList')}</h3>
          <ul class="mt-2 flex flex-wrap gap-2">
            {#each invited as p (p.userId)}<li class="chip bg-surface text-ink">
                {p.displayName}
              </li>{/each}
          </ul>
        {/if}
      </section>
    </div>
  </div>
</div>
