<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import Avatar from '#lib/components/Avatar.svelte';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import PhotoPicker from '#lib/components/PhotoPicker.svelte';
  import { cityName } from '#lib/format.js';
  import { localeNames, useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const user = $derived(page.data.user!);
  const which = $derived(
    (form && 'form' in form ? form.form : (form?.values as { form?: string } | undefined)?.form) ??
      '',
  );
  const v = $derived((which === 'profile' ? (form?.values ?? {}) : {}) as Record<string, unknown>);
  const val = <T,>(k: string, fallback: T): T => (k in v ? (v[k] as T) : fallback);
  const positions = $derived(val<string[]>('positions', user.positions));
  let confirmDelete = $state(false);
  let preview = $state<string | null>(null);
  let sending = $state(false);
</script>

<svelte:head><title>{i18n.t('nav.settings')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-2xl">
  <h1 class="h1">{i18n.t('nav.settings')}</h1>
  {#if data.welcome}
    <div
      class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-pitch-50 p-4 text-sm text-pitch-900"
    >
      <p class="grow basis-60">{i18n.t('settings.welcome')}</p>
      <a href="/games" class="more my-0">
        {i18n.t('home.findGame')}<Icon name="chevron" size={16} class="flip-rtl" />
      </a>
    </div>
  {/if}

  <section class="card mt-6 p-6" id="photo">
    <h2 class="h2">{i18n.t('settings.photo')}</h2>
    <form
      method="POST"
      action="?/avatar"
      enctype="multipart/form-data"
      use:enhance={() => {
        sending = true;
        return async ({ update }) => {
          await update();
          sending = false;
          preview = null;
        };
      }}
      class="mt-4 flex flex-wrap items-center gap-4"
    >
      {#if preview}<img
          src={preview}
          alt=""
          class="h-20 w-20 rounded-full object-cover"
        />{:else}<Avatar name={user.displayName} url={user.avatarUrl} size={80} />{/if}
      <div class="flex flex-col items-start gap-2">
        <PhotoPicker
          label={i18n.t('settings.choosePhoto')}
          busy={sending}
          onpick={(file) => (preview = URL.createObjectURL(file))}
        />
        <p class="text-xs text-muted">{i18n.t('settings.photoHint')}</p>
      </div>
    </form>
    {#if which === 'avatar'}<div class="mt-3">
        <FormMessage {form} success={i18n.t('common.saved')} />
      </div>{/if}
  </section>

  <form
    method="POST"
    action="?/profile"
    use:enhance={() =>
      async ({ update }) =>
        update({ reset: false })}
    class="card mt-6 flex flex-col gap-4 p-6"
    id="profile"
  >
    <h2 class="h2">{i18n.t('settings.profile')}</h2>
    {#if which === 'profile'}<FormMessage {form} success={i18n.t('common.saved')} />{/if}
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
        value={val('displayName', user.displayName)}
      />
      <FieldError {form} name="displayName" />
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label class="label" for="phone">
          {i18n.t('common.phone')}
          <span class="font-normal text-muted">({i18n.t('common.optional')})</span>
        </label>
        <input
          class="input"
          id="phone"
          name="phone"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          placeholder="+212 6…"
          value={val('phone', user.phone ?? '')}
        />
        <FieldError {form} name="phone" />
      </div>
      <div>
        <label class="label" for="cityId">{i18n.t('auth.city')}</label>
        <select class="input" id="cityId" name="cityId">
          {#each data.cities as c (c.id)}<option
              value={c.id}
              selected={c.id === val('cityId', user.cityId)}
            >
              {cityName(c, i18n.locale)}
            </option>{/each}
        </select>
      </div>
    </div>
    <div>
      <label class="label" for="bio">{i18n.t('profile.bio')}</label>
      <textarea
        class="input min-h-24"
        id="bio"
        name="bio"
        maxlength="500"
        placeholder={i18n.t('profile.bioPlaceholder')}>{val('bio', user.bio)}</textarea
      >
      <FieldError {form} name="bio" />
    </div>
    <fieldset>
      <legend class="label">{i18n.t('profile.positions')}</legend>
      <div class="flex flex-wrap gap-2">
        {#each data.meta.positions as p (p)}
          <label class="pill">
            <input
              type="checkbox"
              name="positions"
              value={p}
              checked={positions.includes(p)}
              class="sr-only"
            />{i18n.t(`position.${p}`)}
          </label>
        {/each}
      </div>
    </fieldset>
    <div class="grid gap-4 sm:grid-cols-3">
      <div>
        <label class="label" for="skillLevel">{i18n.t('profile.skillLevel')}</label>
        <select class="input" id="skillLevel" name="skillLevel">
          {#each data.meta.skillLevels as l (l)}<option
              value={l}
              selected={l === val('skillLevel', user.skillLevel)}
            >
              {i18n.t(`skill.${l}`)}
            </option>{/each}
        </select>
      </div>
      <div>
        <label class="label" for="experienceYears">{i18n.t('profile.experience')}</label>
        <input
          class="input"
          type="number"
          inputmode="numeric"
          id="experienceYears"
          name="experienceYears"
          min="0"
          max="60"
          value={val('experienceYears', user.experienceYears)}
        />
      </div>
      <div>
        <label class="label" for="preferredFoot">{i18n.t('profile.foot')}</label>
        <select class="input" id="preferredFoot" name="preferredFoot">
          <option value="">—</option>
          {#each data.meta.feet as f (f)}<option
              value={f}
              selected={f === val('preferredFoot', user.preferredFoot)}
            >
              {i18n.t(`foot.${f}`)}
            </option>{/each}
        </select>
      </div>
    </div>
    <div>
      <label class="label" for="locale">{i18n.t('settings.language')}</label>
      <select class="input" id="locale" name="locale">
        {#each data.meta.locales as l (l)}<option
            value={l}
            selected={l === val('locale', user.locale)}
          >
            {localeNames[l]}
          </option>{/each}
      </select>
    </div>
    <button class="btn-primary self-start">{i18n.t('common.save')}</button>
  </form>

  <form
    method="POST"
    action="?/password"
    use:enhance
    class="card mt-6 flex flex-col gap-4 p-6"
    id="password"
  >
    <h2 class="h2">{i18n.t('settings.password')}</h2>
    {#if which === 'password'}<FormMessage
        {form}
        success={i18n.t('settings.passwordChanged')}
      />{/if}
    <div>
      <label class="label" for="currentPassword">{i18n.t('settings.currentPassword')}</label>
      <input
        class="input"
        type="password"
        id="currentPassword"
        name="currentPassword"
        required
        autocomplete="current-password"
      />
      <FieldError {form} name="currentPassword" />
    </div>
    <div>
      <label class="label" for="newPassword">{i18n.t('settings.newPassword')}</label>
      <input
        class="input"
        type="password"
        id="newPassword"
        name="newPassword"
        required
        minlength="8"
        autocomplete="new-password"
      />
      <FieldError {form} name="newPassword" />
      <p class="mt-1 text-xs text-muted">{i18n.t('auth.passwordHint')}</p>
    </div>
    <button class="btn-secondary self-start">{i18n.t('settings.changePassword')}</button>
  </form>

  {#if user.role === 'player'}
    <section class="card mt-6 p-6" id="owner">
      <h2 class="h2">{i18n.t('settings.becomeOwner')}</h2>
      <p class="mt-1 text-sm text-muted">{i18n.t('settings.becomeOwnerHint')}</p>
      {#if which === 'owner'}<div class="mt-3"><FormMessage {form} /></div>{/if}
      <form method="POST" action="?/owner" use:enhance class="mt-4">
        <button class="btn-secondary">
          <Icon name="building" size={18} />{i18n.t('settings.becomeOwnerCta')}
        </button>
      </form>
    </section>
  {/if}

  <section class="card mt-6 border border-red-200 p-6" id="delete">
    <h2 class="h2 text-red-700">{i18n.t('settings.deleteAccount')}</h2>
    <p class="mt-1 text-sm text-muted">{i18n.t('settings.deleteHint')}</p>
    {#if which === 'delete'}<div class="mt-3"><FormMessage {form} /></div>{/if}
    {#if confirmDelete || which === 'delete'}
      <form method="POST" action="?/delete" use:enhance class="mt-4 flex flex-col gap-3">
        <label class="label" for="deletePassword">{i18n.t('settings.confirmWithPassword')}</label>
        <input
          class="input"
          type="password"
          id="deletePassword"
          name="password"
          required
          autocomplete="current-password"
        />
        <div class="flex gap-2">
          <button class="btn-danger">{i18n.t('settings.deleteForever')}</button>
          <button type="button" class="btn-ghost" onclick={() => (confirmDelete = false)}>
            {i18n.t('common.back')}
          </button>
        </div>
      </form>
    {:else}
      <button
        type="button"
        class="btn-secondary mt-4 text-red-700"
        onclick={() => (confirmDelete = true)}
      >
        {i18n.t('settings.deleteAccount')}
      </button>
    {/if}
  </section>
</div>
