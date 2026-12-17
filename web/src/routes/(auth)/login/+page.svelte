<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { form }: PageProps = $props();
  const i18n = useI18n();
  let busy = $state(false);
  const next = $derived(page.url.searchParams.get('next'));
</script>

<svelte:head><title>{i18n.t('auth.login.title')} · {i18n.t('app.name')}</title></svelte:head>

<h1 class="h1">{i18n.t('auth.login.title')}</h1>
<p class="mt-1 text-muted">{i18n.t('auth.login.subtitle')}</p>

<form
  method="POST"
  class="card mt-6 flex flex-col gap-4 p-6"
  use:enhance={() => {
    busy = true;
    return async ({ update }) => {
      await update();
      busy = false;
    };
  }}
>
  <FormMessage {form} />
  <div>
    <label class="label" for="email">{i18n.t('auth.email')}</label>
    <input
      class="input"
      id="email"
      name="email"
      type="email"
      autocomplete="email"
      required
      value={form?.values?.email ?? ''}
    />
  </div>
  <div>
    <div class="flex items-center justify-between">
      <label class="label" for="password">{i18n.t('auth.password')}</label>
      <a href="/forgot-password" class="mb-1.5 text-xs font-medium text-pitch-700">
        {i18n.t('auth.forgot.link')}
      </a>
    </div>
    <input
      class="input"
      id="password"
      name="password"
      type="password"
      autocomplete="current-password"
      required
    />
  </div>
  <button class="btn-primary w-full" disabled={busy}>{i18n.t('auth.login.submit')}</button>
</form>
<p class="mt-6 text-center text-sm text-muted">
  {i18n.t('auth.noAccount')}
  <a
    class="font-semibold text-pitch-700"
    href="/register{next ? `?next=${encodeURIComponent(next)}` : ''}"
  >
    {i18n.t('nav.register')}
  </a>
</p>
