<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { form }: PageProps = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{i18n.t('auth.forgot.title')} · {i18n.t('app.name')}</title></svelte:head>

<h1 class="h1">{i18n.t('auth.forgot.title')}</h1>
<p class="mt-1 text-muted">{i18n.t('auth.forgot.text')}</p>
<form method="POST" use:enhance class="card mt-6 flex flex-col gap-4 p-6">
  <FormMessage {form} success={i18n.t('auth.forgot.sent')} />
  <div>
    <label class="label" for="email">{i18n.t('auth.email')}</label>
    <input class="input" id="email" name="email" type="email" autocomplete="email" required />
  </div>
  <button class="btn-primary w-full">{i18n.t('auth.forgot.submit')}</button>
</form>
<p class="mt-6 text-center text-sm">
  <a class="font-semibold text-pitch-700" href="/login">{i18n.t('auth.backToLogin')}</a>
</p>
