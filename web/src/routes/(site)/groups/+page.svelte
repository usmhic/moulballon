<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{i18n.t('groups.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-3xl">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 class="h1">{i18n.t('groups.title')}</h1>
      <p class="mt-1 text-muted">{i18n.t('groups.subtitle')}</p>
    </div>
    <a href="/groups/new" class="btn-primary">
      <Icon name="plus" size={18} />{i18n.t('groups.create')}
    </a>
  </div>
  <div class="mt-4"><FormMessage {form} /></div>

  {#if data.invitations.length}
    <section class="mt-6">
      <h2 class="h2">{i18n.t('groups.invitations')}</h2>
      <ul class="mt-3 flex flex-col gap-2">
        {#each data.invitations as inv (inv.id)}
          <li class="card flex flex-wrap items-center gap-3 p-4">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-full bg-pitch-50 text-pitch-700"
            >
              <Icon name="group" size={20} />
            </span>
            <p class="min-w-0 flex-1 text-sm">
              {i18n.t('groups.invitedBy', { name: inv.inviterName, group: inv.groupName })}
            </p>
            <form method="POST" action="?/respond" use:enhance class="flex gap-2">
              <input type="hidden" name="id" value={inv.id} />
              <button name="answer" value="accept" class="btn-primary px-3 py-2">
                {i18n.t('common.accept')}
              </button>
              <button name="answer" value="decline" class="btn-ghost px-3 py-2">
                {i18n.t('common.decline')}
              </button>
            </form>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <section class="mt-6">
    {#if data.groups.length === 0}
      <EmptyState icon="group" title={i18n.t('groups.empty')} text={i18n.t('groups.emptyText')}>
        <a href="/groups/new" class="btn-primary">{i18n.t('groups.create')}</a>
      </EmptyState>
    {:else}
      <ul class="grid gap-3 sm:grid-cols-2">
        {#each data.groups as g (g.id)}
          <li>
            <a
              href="/groups/{g.id}"
              class="card flex h-full flex-col gap-1 p-4 transition hover:shadow-lg"
            >
              <span class="flex items-center justify-between gap-2">
                <span class="truncate font-semibold">{g.name}</span>
                {#if g.myRole && g.myRole !== 'member'}<span class="chip">
                    {i18n.t(`groupRole.${g.myRole}`)}
                  </span>{/if}
              </span>
              {#if g.description}<span class="line-clamp-2 text-sm text-muted">
                  {g.description}
                </span>{/if}
              <span class="mt-auto flex items-center gap-1.5 pt-2 text-sm text-muted">
                <Icon name="users" size={16} />{i18n.t('groups.members', { n: g.membersCount })}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>
