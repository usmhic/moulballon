<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{data.group.name} · {i18n.t('app.name')}</title></svelte:head>

<div class="page flex max-w-md flex-col items-center pt-12 text-center">
  <span class="flex h-16 w-16 items-center justify-center rounded-full bg-pitch-50 text-pitch-700">
    <Icon name="group" size={32} />
  </span>
  <p class="mt-4 text-sm text-muted">{i18n.t('invite.youAreInvited')}</p>
  <h1 class="h1 mt-1">{data.group.name}</h1>
  <p class="mt-1 text-sm text-muted">{i18n.t('groups.members', { n: data.group.membersCount })}</p>
  {#if data.group.description}<p dir="auto" class="mt-4 whitespace-pre-line text-sm">
      {data.group.description}
    </p>{/if}
  <form method="POST" use:enhance class="mt-6 flex w-full flex-col gap-3">
    <FormMessage {form} />
    <button class="btn-primary w-full">{i18n.t('invite.join')}</button>
    <a href="/" class="btn-ghost w-full">{i18n.t('common.notNow')}</a>
  </form>
</div>
