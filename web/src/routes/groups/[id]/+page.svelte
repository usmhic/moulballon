<script lang="ts">
  import { untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { actionUrl } from '#lib/actions.js';
  import { cityCentre, DEFAULT_CITY_ID } from '#lib/cities.js';
  import Avatar from '#lib/components/Avatar.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import GameCard from '#lib/components/GameCard.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import MapView from '#lib/components/MapView.svelte';
  import { cityName, weekdayName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const g = $derived(data.group);
  const me = $derived(page.data.user);
  const inviteUrl = $derived(g.inviteCode ? `${page.url.origin}/invite/${g.inviteCode}` : null);
  const v = $derived(
    (form && 'values' in form ? (form.values ?? {}) : {}) as Record<string, string | null>,
  );
  let copied = $state(false);
  let where = $state<'venue' | 'other'>('venue');
  let pick = $state<{ lat: number; lng: number }>(
    untrack(() => cityCentre(data.cities, data.group.cityId ?? page.data.user?.cityId)),
  );
  let confirmDelete = $state(false);

  async function copy() {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }
  const canRemove = (role: string) =>
    g.myRole === 'owner' ? role !== 'owner' : g.myRole === 'admin' && role === 'member';
  const success = $derived(
    form && 'saved' in form
      ? i18n.t('common.saved')
      : form && 'invited' in form
        ? i18n.t('groups.inviteSent')
        : form && 'scheduled' in form
          ? i18n.t('groups.scheduleCreated')
          : '',
  );
</script>

<svelte:head><title>{g.name} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-4xl">
  <a href="/groups" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('groups.title')}
  </a>

  <header class="card p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h1 class="h1">{g.name}</h1>
        <p class="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Icon name="users" size={16} />{i18n.t('groups.members', { n: g.membersCount })}
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <a href="/games/new?group={g.id}" class="btn-primary">
          <Icon name="plus" size={18} />{i18n.t('groups.newGame')}
        </a>
        {#if g.myRole && g.myRole !== 'owner'}
          <form method="POST" action={actionUrl(page.url, 'leave')} use:enhance>
            <button class="btn-ghost">{i18n.t('groups.leave')}</button>
          </form>
        {/if}
      </div>
    </div>
    {#if g.description}<p dir="auto" class="mt-4 whitespace-pre-line text-sm leading-relaxed">
        {g.description}
      </p>{/if}
    {#if data.manager && inviteUrl}
      <div class="mt-5 rounded-xl bg-surface p-4">
        <p class="text-sm font-medium">{i18n.t('groups.inviteLink')}</p>
        <p class="mt-0.5 text-xs text-muted">{i18n.t('groups.inviteLinkHint')}</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <input
            class="input min-w-0 flex-1 font-mono text-xs"
            readonly
            value={inviteUrl}
            aria-label={i18n.t('groups.inviteLink')}
          />
          <button type="button" class="btn-secondary" onclick={copy}>
            <Icon name={copied ? 'check' : 'copy'} size={18} />{i18n.t(
              copied ? 'common.copied' : 'common.copy',
            )}
          </button>
          <form method="POST" action={actionUrl(page.url, 'rotate')} use:enhance>
            <button class="btn-ghost" title={i18n.t('groups.rotateHint')}>
              <Icon name="repeat" size={18} />{i18n.t('groups.rotate')}
            </button>
          </form>
        </div>
      </div>
    {/if}
  </header>

  <nav class="mt-6 flex gap-1 overflow-x-auto border-b border-line" aria-label={g.name}>
    {#each ['games', 'members', 'schedules', ...(data.manager ? ['settings'] : [])] as const as tab (tab)}
      <a
        href="?tab={tab}"
        data-sveltekit-noscroll
        class="-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold {data.tab ===
        tab
          ? 'border-pitch-700 text-pitch-800'
          : 'border-transparent text-muted hover:text-ink'}"
        aria-current={data.tab === tab ? 'page' : undefined}
      >
        {i18n.t(`groups.tab.${tab}`)}
      </a>
    {/each}
  </nav>

  <div class="mt-5 flex flex-col gap-5">
    <FormMessage {form} {success} />

    {#if data.tab === 'games'}
      {#if data.games.length === 0}
        <EmptyState
          icon="calendar"
          title={i18n.t('groups.noGames')}
          text={i18n.t('groups.noGamesText')}
        />
      {:else}
        <div class="grid gap-4 sm:grid-cols-2">
          {#each data.games as game (game.id)}<GameCard {game} />{/each}
        </div>
      {/if}
    {:else if data.tab === 'members'}
      <ul class="card divide-y divide-line">
        {#each data.members as m (m.userId)}
          <li class="flex flex-wrap items-center gap-3 p-3">
            <a href="/players/{m.userId}" class="flex min-w-0 flex-1 items-center gap-3">
              <Avatar name={m.displayName} url={m.avatarUrl} size={40} />
              <span class="min-w-0">
                <span class="block truncate font-semibold">
                  {m.displayName}{m.userId === me?.id ? ` (${i18n.t('common.you')})` : ''}
                </span>
                <span class="block truncate text-sm text-muted">
                  {[
                    i18n.t(`skill.${m.skillLevel}`),
                    ...m.positions.map((pos) => i18n.t(`position.${pos}`)),
                  ].join(' · ')}
                </span>
              </span>
            </a>
            {#if m.role !== 'member'}<span class="chip">{i18n.t(`groupRole.${m.role}`)}</span>{/if}
            {#if m.userId !== me?.id && (g.myRole === 'owner' || canRemove(m.role))}
              <form method="POST" use:enhance class="flex gap-1">
                <input type="hidden" name="userId" value={m.userId} />
                {#if g.myRole === 'owner' && m.role !== 'owner'}
                  <input
                    type="hidden"
                    name="role"
                    value={m.role === 'admin' ? 'member' : 'admin'}
                  />
                  <button
                    formaction={actionUrl(page.url, 'role')}
                    class="btn-ghost px-3 py-1.5 text-xs"
                  >
                    {i18n.t(m.role === 'admin' ? 'groups.demote' : 'groups.promote')}
                  </button>
                {/if}
                {#if canRemove(m.role)}
                  <button
                    formaction={actionUrl(page.url, 'remove')}
                    class="btn-ghost px-3 py-1.5 text-xs text-red-700"
                  >
                    {i18n.t('groups.remove')}
                  </button>
                {/if}
              </form>
            {/if}
          </li>
        {/each}
      </ul>
      {#if data.manager}
        <section class="card p-5">
          <h2 class="h2">{i18n.t('groups.invitePlayers')}</h2>
          {#if data.invitable.length === 0}
            <p class="mt-2 text-sm text-muted">
              {i18n.t('groups.inviteNone')}
              <a class="link" href="/players">{i18n.t('players.title')}</a>
            </p>
          {:else}
            <form
              method="POST"
              action={actionUrl(page.url, 'invite')}
              use:enhance
              class="mt-3 flex flex-wrap gap-2"
            >
              <select
                name="userId"
                class="input min-w-0 flex-1"
                aria-label={i18n.t('groups.invitePlayers')}
              >
                {#each data.invitable as c (c.id)}<option value={c.player.id}>
                    {c.player.displayName}
                  </option>{/each}
              </select>
              <button class="btn-primary">{i18n.t('groups.invite')}</button>
            </form>
          {/if}
          {#if data.invitations.length}
            <p class="mt-4 text-sm font-medium">{i18n.t('groups.pendingInvites')}</p>
            <ul class="mt-1 text-sm text-muted">
              {#each data.invitations as inv (inv.id)}<li>{inv.inviteeName}</li>{/each}
            </ul>
          {/if}
        </section>
      {/if}
    {:else if data.tab === 'schedules'}
      <p class="text-sm text-muted">{i18n.t('groups.schedulesHint')}</p>
      {#if data.schedules.length === 0}
        <EmptyState icon="repeat" title={i18n.t('groups.noSchedules')} />
      {:else}
        <ul class="card divide-y divide-line">
          {#each data.schedules as sc (sc.id)}
            <li class="flex items-center gap-3 p-4">
              <span
                class="flex h-10 w-10 items-center justify-center rounded-full bg-pitch-50 text-pitch-700"
              >
                <Icon name="repeat" size={20} />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate font-semibold">{sc.title}</span>
                <span class="block truncate text-sm text-muted">
                  {i18n.t('groups.every', {
                    day: weekdayName(sc.weekday, i18n.locale),
                    time: sc.startTime,
                  })} · {sc.format} · {sc.locationName}
                </span>
              </span>
              {#if data.manager}
                <form method="POST" action={actionUrl(page.url, 'unschedule')} use:enhance>
                  <input type="hidden" name="scheduleId" value={sc.id} />
                  <button class="btn-ghost px-2" aria-label={i18n.t('common.delete')}>
                    <Icon name="trash" size={18} />
                  </button>
                </form>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
      {#if data.manager}
        <form
          method="POST"
          action={actionUrl(page.url, 'schedule')}
          use:enhance
          class="card grid gap-4 p-5 sm:grid-cols-2"
        >
          <h2 class="h2 sm:col-span-2">{i18n.t('groups.newSchedule')}</h2>
          <div class="sm:col-span-2">
            <label class="label" for="title">{i18n.t('game.title')}</label>
            <input
              class="input"
              id="title"
              name="title"
              required
              minlength="3"
              maxlength="80"
              value={v.title ?? ''}
              placeholder={i18n.t('groups.schedulePlaceholder')}
            />
            <FieldError {form} name="title" />
          </div>
          <div>
            <label class="label" for="weekday">{i18n.t('groups.weekday')}</label>
            <select class="input" id="weekday" name="weekday">
              {#each [1, 2, 3, 4, 5, 6, 0] as wd (wd)}<option
                  value={wd}
                  selected={v.weekday === String(wd)}
                >
                  {weekdayName(wd, i18n.locale)}
                </option>{/each}
            </select>
          </div>
          <div>
            <label class="label" for="startTime">{i18n.t('booking.time')}</label>
            <input
              class="input"
              type="time"
              id="startTime"
              name="startTime"
              required
              value={v.startTime ?? '20:00'}
              step="900"
            />
            <FieldError {form} name="startTime" />
          </div>
          <div>
            <label class="label" for="durationMinutes">{i18n.t('game.duration')}</label>
            <select class="input" id="durationMinutes" name="durationMinutes">
              {#each [60, 90, 120] as d (d)}<option value={d}>
                  {i18n.t('common.minutes', { n: d })}
                </option>{/each}
            </select>
          </div>
          <div>
            <label class="label" for="format">{i18n.t('game.format')}</label>
            <select class="input" id="format" name="format">
              {#each data.formats as f (f)}<option value={f}>{f}</option>{/each}
            </select>
          </div>
          <div>
            <label class="label" for="skillLevel">{i18n.t('game.level')}</label>
            <select class="input" id="skillLevel" name="skillLevel">
              {#each data.levels as l (l)}<option value={l}>{i18n.t(`skill.${l}`)}</option>{/each}
            </select>
          </div>
          <div>
            <label class="label" for="maxPlayers">
              {i18n.t('game.maxPlayers')}
              <span class="font-normal text-muted">({i18n.t('common.optional')})</span>
            </label>
            <input class="input" type="number" id="maxPlayers" name="maxPlayers" min="2" max="30" />
          </div>
          <fieldset class="flex gap-2 sm:col-span-2">
            <legend class="label">{i18n.t('game.where')}</legend>
            <label
              class="chip cursor-pointer {where === 'venue'
                ? 'bg-pitch-700 text-white'
                : 'bg-surface text-ink'}"
            >
              <input class="sr-only" type="radio" bind:group={where} value="venue" />{i18n.t(
                'game.new.source.venue',
              )}
            </label>
            <label
              class="chip cursor-pointer {where === 'other'
                ? 'bg-pitch-700 text-white'
                : 'bg-surface text-ink'}"
            >
              <input class="sr-only" type="radio" bind:group={where} value="other" />{i18n.t(
                'game.new.source.free',
              )}
            </label>
          </fieldset>
          {#if where === 'venue'}
            <div class="sm:col-span-2">
              <label class="label" for="venueId">{i18n.t('nav.venues')}</label>
              <select class="input" id="venueId" name="venueId" required>
                {#each data.venues as venue (venue.id)}<option value={venue.id}>
                    {venue.name}
                  </option>{/each}
              </select>
              <p class="mt-1 text-xs text-muted">{i18n.t('groups.venueHint')}</p>
            </div>
          {:else}
            <div class="sm:col-span-2">
              <label class="label" for="locationName">{i18n.t('game.locationName')}</label>
              <input class="input" id="locationName" name="locationName" required maxlength="120" />
              <FieldError {form} name="locationName" />
            </div>
            <input
              type="hidden"
              name="cityId"
              value={g.cityId ?? page.data.user?.cityId ?? DEFAULT_CITY_ID}
            />
            <input type="hidden" name="lat" value={pick.lat} />
            <input type="hidden" name="lng" value={pick.lng} />
            <div class="sm:col-span-2">
              <MapView styleUrl={page.data.mapStyle} bind:pick class="h-64" zoom={13} />
            </div>
          {/if}
          <button class="btn-primary sm:col-span-2">{i18n.t('groups.createSchedule')}</button>
        </form>
      {/if}
    {:else if data.tab === 'settings' && data.manager}
      <form
        method="POST"
        action={actionUrl(page.url, 'update')}
        use:enhance
        class="card flex flex-col gap-4 p-5"
      >
        <div>
          <label class="label" for="name">{i18n.t('groups.name')}</label>
          <input
            class="input"
            id="name"
            name="name"
            required
            minlength="3"
            maxlength="80"
            value={v.name ?? g.name}
          />
          <FieldError {form} name="name" />
        </div>
        <div>
          <label class="label" for="description">{i18n.t('groups.description')}</label>
          <textarea class="input min-h-24" id="description" name="description" maxlength="1000"
            >{v.description ?? g.description}</textarea
          >
        </div>
        <div>
          <label class="label" for="cityId">{i18n.t('auth.city')}</label>
          <select class="input" id="cityId" name="cityId">
            {#each data.cities as c (c.id)}<option value={c.id} selected={c.id === g.cityId}>
                {cityName(c, i18n.locale)}
              </option>{/each}
          </select>
        </div>
        <button class="btn-primary self-start">{i18n.t('common.save')}</button>
      </form>
      {#if g.myRole === 'owner'}
        <section class="card border border-red-200 p-5">
          <h2 class="h2 text-red-700">{i18n.t('groups.delete')}</h2>
          <p class="mt-1 text-sm text-muted">{i18n.t('groups.deleteHint')}</p>
          {#if confirmDelete}
            <form
              method="POST"
              action={actionUrl(page.url, 'delete')}
              use:enhance
              class="mt-3 flex gap-2"
            >
              <button class="btn-danger">{i18n.t('groups.deleteConfirm')}</button>
              <button type="button" class="btn-ghost" onclick={() => (confirmDelete = false)}>
                {i18n.t('common.back')}
              </button>
            </form>
          {:else}
            <button
              type="button"
              class="btn-secondary mt-3 text-red-700"
              onclick={() => (confirmDelete = true)}
            >
              {i18n.t('groups.delete')}
            </button>
          {/if}
        </section>
      {/if}
    {/if}
  </div>
</div>
