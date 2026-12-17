<script lang="ts">
  import { page } from '$app/state';
  import Icon from '#lib/components/Icon.svelte';
  import { errorMessage, useI18n } from '#lib/i18n/index.js';

  const i18n = useI18n();
  const status = $derived(page.status);
  const title = $derived(
    status === 404
      ? i18n.t('error.notFound')
      : status === 403
        ? i18n.t('error.forbidden')
        : i18n.t('error.generic'),
  );
  const detail = $derived(
    status >= 500
      ? i18n.t('error.retry')
      : errorMessage(i18n.t, page.error?.code, page.error?.message),
  );
</script>

<svelte:head><title>{title} · {i18n.t('app.name')}</title></svelte:head>

<div class="page flex max-w-md flex-col items-center pt-16 text-center">
  <span class="flex h-16 w-16 items-center justify-center rounded-full bg-pitch-50 text-pitch-700">
    <Icon name="ball" size={32} />
  </span>
  <p class="mt-4 text-5xl font-bold text-pitch-800">{status}</p>
  <h1 class="h1 mt-2">{title}</h1>
  {#if detail}<p class="mt-2 text-muted">{detail}</p>{/if}
  <div class="mt-6 flex gap-2">
    <a href="/" class="btn-primary"><Icon name="home" size={18} />{i18n.t('nav.home')}</a>
    <button type="button" class="btn-secondary" onclick={() => history.back()}>
      {i18n.t('common.back')}
    </button>
  </div>
</div>
