<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { form }: PageProps = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{i18n.t('auth.reset.title')} · {i18n.t('app.name')}</title></svelte:head>

<h1 class="h1">{i18n.t('auth.reset.title')}</h1>
<form method="POST" use:enhance class="card mt-6 flex flex-col gap-4 p-6">
  <FormMessage {form} />
  <div>
    <label class="label" for="password">{i18n.t('auth.newPassword')}</label>
    <input
      class="input"
      id="password"
      name="password"
      type="password"
      autocomplete="new-password"
      required
      minlength="8"
    />
    <p class="mt-1 text-xs text-muted">{i18n.t('auth.passwordHint')}</p>
    <FieldError {form} name="password" />
  </div>
  <button class="btn-primary w-full">{i18n.t('auth.reset.submit')}</button>
</form>
