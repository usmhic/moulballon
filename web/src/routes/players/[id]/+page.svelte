<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import Avatar from '#lib/components/Avatar.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const p = $derived(data.player);
  const me = $derived(page.data.user);
  const self = $derived(me?.id === p.id);
  const conn = $derived(p.connection);
  const counts = $derived(new Map(p.endorsements.map((e) => [e.skill, e])));
  const memberSince = $derived(
    new Intl.DateTimeFormat(i18n.locale, { month: 'long', year: 'numeric' }).format(
      new Date(p.createdAt),
    ),
  );
</script>

<svelte:head><title>{p.displayName} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-3xl">
  <a href="/players" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('players.title')}
  </a>
  <section class="card p-6">
    <div class="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-start">
      <Avatar name={p.displayName} url={p.avatarUrl} size={88} />
      <div class="min-w-0 flex-1">
        <h1 class="h1">{p.displayName}</h1>
        <p class="mt-1 text-muted">{i18n.t('player.memberSince', { date: memberSince })}</p>
        <div class="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
          <span class="chip">{i18n.t(`skill.${p.skillLevel}`)}</span>
          {#each p.positions as pos (pos)}<span class="chip bg-surface text-ink">
              {i18n.t(`position.${pos}`)}
            </span>{/each}
          {#if p.preferredFoot}<span class="chip bg-surface text-ink">
              {i18n.t(`foot.${p.preferredFoot}`)}
            </span>{/if}
        </div>
      </div>
      <div class="flex flex-col gap-2">
        {#if self}
          <a href="/settings" class="btn-secondary">
            <Icon name="edit" size={18} />{i18n.t('player.editProfile')}
          </a>
        {:else if !conn}
          <form method="POST" action="?/connect" use:enhance>
            <button class="btn-primary">
              <Icon name="plus" size={18} />{i18n.t('player.connect')}
            </button>
          </form>
        {:else if conn.status === 'pending' && !conn.outgoing}
          <form method="POST" action="?/accept" use:enhance>
            <input type="hidden" name="connectionId" value={conn.id} />
            <button class="btn-primary">
              <Icon name="check" size={18} />{i18n.t('connections.accept')}
            </button>
          </form>
        {:else}
          <form method="POST" action="?/disconnect" use:enhance>
            <input type="hidden" name="connectionId" value={conn.id} />
            <button class="btn-secondary">
              {#if conn.status === 'accepted'}<Icon name="check" size={18} />{i18n.t(
                  'player.connected',
                )}{:else}{i18n.t('player.requestSent')}{/if}
            </button>
          </form>
        {/if}
      </div>
    </div>

    {#if p.bio}<p dir="auto" class="mt-6 whitespace-pre-line text-sm leading-relaxed">
        {p.bio}
      </p>{/if}

    <dl class="mt-6 grid grid-cols-3 gap-3 text-center">
      <div class="rounded-xl bg-surface p-3">
        <dd class="text-2xl font-bold">{p.gamesPlayed}</dd>
        <dt class="text-xs text-muted">{i18n.t('player.games')}</dt>
      </div>
      <div class="rounded-xl bg-surface p-3">
        <dd class="text-2xl font-bold">{p.experienceYears}</dd>
        <dt class="text-xs text-muted">{i18n.t('player.yearsPlaying')}</dt>
      </div>
      <div class="rounded-xl bg-surface p-3">
        <dd class="text-2xl font-bold">{p.connectionsCount}</dd>
        <dt class="text-xs text-muted">{i18n.t('connections.title')}</dt>
      </div>
    </dl>
    <div class="mt-4"><FormMessage {form} /></div>
  </section>

  <section class="card mt-6 p-6">
    <h2 class="h2">{i18n.t('player.endorsements')}</h2>
    <p class="mt-1 text-sm text-muted">
      {i18n.t(self ? 'player.endorsementsSelf' : 'player.endorsementsHint')}
    </p>
    <ul class="mt-4 grid gap-2 sm:grid-cols-2">
      {#each data.skills as skill (skill)}
        {@const e = counts.get(skill)}
        <li
          class="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-2.5"
        >
          <span class="font-medium">{i18n.t(`endorse.${skill}`)}</span>
          <span class="flex items-center gap-2">
            <span class="text-sm font-semibold text-muted">{e?.count ?? 0}</span>
            {#if me && !self}
              <form method="POST" action="?/endorse" use:enhance>
                <input type="hidden" name="skill" value={skill} />
                {#if e?.endorsedByMe}<input type="hidden" name="undo" value="1" />{/if}
                <button
                  class="flex h-8 w-8 items-center justify-center rounded-full border transition {e?.endorsedByMe
                    ? 'border-pitch-700 bg-pitch-700 text-white'
                    : 'border-line hover:border-pitch-600'}"
                  aria-pressed={e?.endorsedByMe ?? false}
                  aria-label={i18n.t('player.endorse', { skill: i18n.t(`endorse.${skill}`) })}
                >
                  <Icon name="thumb" size={16} />
                </button>
              </form>
            {/if}
          </span>
        </li>
      {/each}
    </ul>
  </section>
</div>
