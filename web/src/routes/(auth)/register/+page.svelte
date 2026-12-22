<script lang="ts">
  import { untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { DEFAULT_CITY_ID } from '#lib/cities.js';
  import { cityName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  let busy = $state(false);
  let role = $state(untrack(() => form?.values?.role ?? data.role));
  const cityLabel = (c: (typeof data.cities)[number]) => cityName(c, i18n.locale);
</script>

<svelte:head><title>{i18n.t('auth.register.title')} · {i18n.t('app.name')}</title></svelte:head>

<h1 class="h1">{i18n.t('auth.register.title')}</h1>
<p class="mt-1 text-muted">{i18n.t('auth.register.subtitle')}</p>

<form
  method="POST"
  class="card mt-6 flex flex-col gap-4 p-6"
  use:enhance={() => {
    busy = true;
    return async ({ update }) => {
      await update({ reset: false });
      busy = false;
    };
  }}
>
  <FormMessage {form} />
  <fieldset>
    <legend class="label">{i18n.t('auth.iWantTo')}</legend>
    <div class="grid grid-cols-2 gap-2">
      {#each ['player', 'owner'] as r (r)}
        <label
          class="flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-sm {role === r
            ? 'border-pitch-600 bg-pitch-50'
            : 'border-line'}"
        >
          <input type="radio" name="role" value={r} bind:group={role} class="sr-only" />
          <Icon name={r === 'owner' ? 'building' : 'ball'} />
          <span class="font-semibold">{i18n.t(`auth.role.${r}`)}</span>
          <span class="text-xs text-muted">{i18n.t(`auth.role.${r}.hint`)}</span>
        </label>
      {/each}
    </div>
  </fieldset>
  <div>
    <label class="label" for="displayName">{i18n.t('auth.displayName')}</label>
    <input
      class="input"
      id="displayName"
      name="displayName"
      autocomplete="name"
      required
      minlength="2"
      maxlength="60"
      value={form?.values?.displayName ?? ''}
      aria-invalid={!!form?.fields?.displayName}
    />
    <FieldError {form} name="displayName" />
  </div>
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
      aria-invalid={!!form?.fields?.email}
    />
    <FieldError {form} name="email" />
  </div>
  <div>
    <label class="label" for="password">{i18n.t('auth.password')}</label>
    <input
      class="input"
      id="password"
      name="password"
      type="password"
      autocomplete="new-password"
      required
      minlength="8"
      aria-invalid={!!form?.fields?.password}
      aria-describedby="pw-hint"
    />
    <p id="pw-hint" class="mt-1 text-xs text-muted">{i18n.t('auth.passwordHint')}</p>
    <FieldError {form} name="password" />
  </div>
  <div>
    <label class="label" for="cityId">{i18n.t('auth.city')}</label>
    <select class="input" id="cityId" name="cityId">
      {#each data.cities as c (c.id)}
        <option value={c.id} selected={(form?.values?.cityId ?? DEFAULT_CITY_ID) === c.id}>
          {cityLabel(c)}
        </option>
      {/each}
    </select>
  </div>
  <button class="btn-primary w-full" disabled={busy}>{i18n.t('auth.register.submit')}</button>
  <p class="text-center text-xs text-muted">{i18n.t('auth.terms')}</p>
</form>
<p class="mt-6 text-center text-sm text-muted">
  {i18n.t('auth.haveAccount')}
  <a class="font-semibold text-pitch-700" href="/login">{i18n.t('nav.login')}</a>
</p>
