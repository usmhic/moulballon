<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon, { type IconName } from '#lib/components/Icon.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { form }: PageProps = $props();
  const i18n = useI18n();
  const points: { icon: IconName; key: string }[] = [
    { icon: 'calendar', key: 'calendar' },
    { icon: 'card', key: 'payments' },
    { icon: 'users', key: 'players' },
    { icon: 'chart', key: 'stats' },
  ];
</script>

<svelte:head><title>{i18n.t('owner.start.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-3xl">
  <section class="card overflow-hidden">
    <div class="bg-gradient-to-br from-pitch-700 to-pitch-900 p-8 text-white">
      <Icon name="building" size={36} />
      <h1 class="mt-3 text-3xl font-bold">{i18n.t('owner.start.title')}</h1>
      <p class="mt-2 max-w-xl text-white/85">{i18n.t('owner.start.subtitle')}</p>
    </div>
    <ul class="grid gap-4 p-6 sm:grid-cols-2">
      {#each points as p (p.key)}
        <li class="flex gap-3">
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pitch-50 text-pitch-700"
          >
            <Icon name={p.icon} size={20} />
          </span>
          <span>
            <span class="block font-semibold">{i18n.t(`owner.start.${p.key}.title`)}</span><span
              class="text-sm text-muted"
            >
              {i18n.t(`owner.start.${p.key}.text`)}
            </span>
          </span>
        </li>
      {/each}
    </ul>
    <div class="border-t border-line p-6">
      <FormMessage {form} />
      {#if page.data.user}
        <form method="POST" use:enhance class="mt-2">
          <button class="btn-primary">{i18n.t('owner.start.cta')}</button>
        </form>
        <p class="mt-2 text-xs text-muted">{i18n.t('owner.start.note')}</p>
      {:else}
        <a href="/register?role=owner" class="btn-primary">{i18n.t('owner.start.register')}</a>
        <a href="/login?next=/owner/start" class="btn-ghost">{i18n.t('auth.login')}</a>
      {/if}
    </div>
  </section>
</div>
