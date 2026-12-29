<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { DEFAULT_CITY_ID } from '#lib/cities.js';
  import { cityName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const v = $derived((form?.values ?? {}) as Record<string, string | null>);
  const cityId = $derived(v.cityId ?? page.data.user?.cityId ?? DEFAULT_CITY_ID);
</script>

<svelte:head><title>{i18n.t('groups.create')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-xl">
  <a href="/groups" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('groups.title')}
  </a>
  <h1 class="h1">{i18n.t('groups.create')}</h1>
  <p class="mt-1 text-muted">{i18n.t('groups.createHint')}</p>
  <form method="POST" use:enhance class="card mt-6 flex flex-col gap-4 p-6">
    <FormMessage {form} />
    <div>
      <label class="label" for="name">{i18n.t('groups.name')}</label>
      <input
        class="input"
        id="name"
        name="name"
        required
        minlength="3"
        maxlength="80"
        value={v.name ?? ''}
        aria-invalid={!!form?.fields?.name}
      />
      <FieldError {form} name="name" />
    </div>
    <div>
      <label class="label" for="description">
        {i18n.t('groups.description')}
        <span class="font-normal text-muted">({i18n.t('common.optional')})</span>
      </label>
      <textarea class="input min-h-24" id="description" name="description" maxlength="1000"
        >{v.description ?? ''}</textarea
      >
      <FieldError {form} name="description" />
    </div>
    <div>
      <label class="label" for="cityId">{i18n.t('auth.city')}</label>
      <select class="input" id="cityId" name="cityId">
        {#each data.cities as c (c.id)}<option value={c.id} selected={c.id === cityId}>
            {cityName(c, i18n.locale)}
          </option>{/each}
      </select>
    </div>
    <button class="btn-primary">{i18n.t('groups.create')}</button>
  </form>
</div>
