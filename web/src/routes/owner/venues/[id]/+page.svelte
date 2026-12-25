<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { actionUrl } from '#lib/actions.js';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import VenueFields from '#lib/components/VenueFields.svelte';
  import { dateTime, money, weekdayName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const v = $derived(data.venue);
  const which = $derived(
    ((form?.values as { form?: string } | undefined)?.form ??
      (form && 'form' in form ? form.form : '')) as string,
  );
  const values = $derived((form?.values ?? {}) as Record<string, unknown>);
  const ready = $derived(v.pitches.some((p) => p.active) && v.hours.length > 0);
  const tabs = ['details', 'pitches', 'hours', 'photos', 'closures'] as const;
  const days = [1, 2, 3, 4, 5, 6, 0];
  const hoursFor = (wd: number) => v.hours.find((h) => h.weekday === wd);
  let editing = $state<string | null>(null);
  let adding = $state(false);
  const tone = {
    draft: 'bg-slate-100 text-slate-700',
    published: 'bg-pitch-100 text-pitch-800',
    suspended: 'bg-red-50 text-red-700',
  } as const;
  const keep =
    () =>
    async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) =>
      update({ reset: false });
  const done =
    () =>
    async ({ update, result }: { update: () => Promise<void>; result: { type: string } }) => {
      await update();
      if (result.type === 'success') {
        editing = null;
        adding = false;
      }
    };
</script>

<svelte:head><title>{v.name} · {i18n.t('owner.title')}</title></svelte:head>

{#snippet pitchFields(p: (typeof v.pitches)[number] | null)}
  <div class="grid gap-3 sm:grid-cols-2">
    <div class="sm:col-span-2">
      <label class="label" for="pn-{p?.id ?? 'new'}">{i18n.t('owner.pitch.name')}</label>
      <input
        class="input"
        id="pn-{p?.id ?? 'new'}"
        name="name"
        required
        maxlength="60"
        value={p?.name ?? ''}
        placeholder={i18n.t('owner.pitch.namePlaceholder')}
      />
      <FieldError {form} name="name" />
    </div>
    <div>
      <label class="label" for="pf-{p?.id ?? 'new'}">{i18n.t('game.format')}</label>
      <select class="input" id="pf-{p?.id ?? 'new'}" name="format">
        {#each data.meta.formats as f (f)}<option value={f} selected={f === (p?.format ?? '5v5')}>
            {f}
          </option>{/each}
      </select>
    </div>
    <div>
      <label class="label" for="ps-{p?.id ?? 'new'}">{i18n.t('owner.pitch.surface')}</label>
      <select class="input" id="ps-{p?.id ?? 'new'}" name="surface">
        {#each data.meta.surfaces as s (s)}<option
            value={s}
            selected={s === (p?.surface ?? 'artificial_turf')}
          >
            {i18n.t(`surface.${s}`)}
          </option>{/each}
      </select>
    </div>
    <div>
      <label class="label" for="pp-{p?.id ?? 'new'}">{i18n.t('owner.pitch.price')}</label>
      <input
        class="input"
        id="pp-{p?.id ?? 'new'}"
        name="price"
        inputmode="decimal"
        required
        value={p ? p.pricePerHourCents / 100 : ''}
        placeholder="300"
      />
      <FieldError {form} name="pricePerHourCents" />
    </div>
    <div>
      <label class="label" for="pl-{p?.id ?? 'new'}">{i18n.t('owner.pitch.slot')}</label>
      <select class="input" id="pl-{p?.id ?? 'new'}" name="slotMinutes">
        {#each data.meta.slotLengths as m (m)}<option
            value={m}
            selected={m === (p?.slotMinutes ?? 60)}
          >
            {i18n.t('common.minutes', { n: m })}
          </option>{/each}
      </select>
    </div>
    <div class="flex flex-wrap gap-4 sm:col-span-2">
      <label class="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="covered"
          checked={p?.covered ?? false}
          class="h-4 w-4 accent-pitch-700"
        />{i18n.t('venue.covered')}
      </label>
      <label class="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="lit"
          checked={p?.lit ?? true}
          class="h-4 w-4 accent-pitch-700"
        />{i18n.t('venue.lit')}
      </label>
      {#if p}
        <input type="hidden" name="active" value="0" />
        <label class="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            value="1"
            checked={p.active}
            class="h-4 w-4 accent-pitch-700"
          />{i18n.t('owner.pitch.active')}
        </label>
      {/if}
    </div>
  </div>
{/snippet}

<div class="page max-w-4xl">
  <a href="/owner" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('owner.title')}
  </a>
  <header class="flex flex-wrap items-start justify-between gap-3">
    <div class="min-w-0">
      <div class="flex items-center gap-2">
        <h1 class="h1 truncate">{v.name}</h1>
        <span class="chip {tone[v.status]}">{i18n.t(`venueStatus.${v.status}`)}</span>
      </div>
      <p class="mt-1 text-sm text-muted">{v.address}</p>
    </div>
    <div class="flex flex-wrap gap-2">
      {#if v.status === 'published'}<a href="/venues/{v.id}" class="btn-secondary">
          {i18n.t('owner.venue.viewPublic')}
        </a>{/if}
      {#if v.status !== 'suspended'}
        <form method="POST" action={actionUrl(page.url, 'status')} use:enhance>
          {#if v.status === 'draft'}
            <input type="hidden" name="status" value="published" />
            <button
              class="btn-primary"
              disabled={!ready}
              title={ready ? '' : i18n.t('errors.venue_incomplete')}
            >
              {i18n.t('owner.venue.publish')}
            </button>
          {:else}
            <input type="hidden" name="status" value="draft" />
            <button class="btn-ghost">{i18n.t('owner.venue.unpublish')}</button>
          {/if}
        </form>
      {/if}
    </div>
  </header>

  {#if data.created}<p class="mt-4 rounded-xl bg-pitch-50 p-4 text-sm text-pitch-900">
      {i18n.t('owner.venue.created')}
    </p>{/if}
  {#if v.status === 'draft'}
    <ol class="mt-4 flex flex-wrap gap-2 text-sm">
      <li class="chip {v.pitches.length ? '' : 'bg-amber-50 text-amber-800'}">
        <Icon name={v.pitches.length ? 'check' : 'info'} size={14} />{i18n.t(
          'owner.checklist.pitch',
        )}
      </li>
      <li class="chip {v.hours.length ? '' : 'bg-amber-50 text-amber-800'}">
        <Icon name={v.hours.length ? 'check' : 'info'} size={14} />{i18n.t('owner.checklist.hours')}
      </li>
      <li class="chip {v.photos.length ? '' : 'bg-surface text-muted'}">
        <Icon name={v.photos.length ? 'check' : 'image'} size={14} />{i18n.t(
          'owner.checklist.photos',
        )}
      </li>
    </ol>
  {:else if v.status === 'suspended'}
    <p class="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">
      {i18n.t('owner.venue.suspendedNotice')}
    </p>
  {/if}
  {#if which === 'status'}<div class="mt-4"><FormMessage {form} /></div>{/if}

  <nav class="mt-6 flex gap-1 overflow-x-auto border-b border-line" aria-label={v.name}>
    {#each tabs as tab (tab)}
      <a
        href="?tab={tab}"
        data-sveltekit-noscroll
        class="-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold {data.tab ===
        tab
          ? 'border-pitch-700 text-pitch-800'
          : 'border-transparent text-muted hover:text-ink'}"
        aria-current={data.tab === tab ? 'page' : undefined}
      >
        {i18n.t(`owner.tab.${tab}`)}
      </a>
    {/each}
  </nav>

  <div class="mt-5">
    {#if data.tab === 'details'}
      <form
        method="POST"
        action={actionUrl(page.url, 'update')}
        use:enhance={keep}
        class="card flex flex-col gap-4 p-6"
      >
        {#if which === 'details'}<FormMessage {form} success={i18n.t('common.saved')} />{/if}
        <VenueFields
          venue={v}
          cities={data.cities}
          amenities={data.meta.amenities}
          values={which === 'details' ? values : {}}
          {form}
        />
        <button class="btn-primary self-start">{i18n.t('common.save')}</button>
      </form>
    {:else if data.tab === 'pitches'}
      <div class="flex flex-col gap-3">
        {#if form && which !== 'addPitch' && which.startsWith('pitch:')}<FormMessage {form} />{/if}
        {#each v.pitches as p (p.id)}
          <div class="card p-4">
            {#if editing === p.id}
              <form
                method="POST"
                action={actionUrl(page.url, 'updatePitch')}
                use:enhance={done}
                class="flex flex-col gap-3"
              >
                <input type="hidden" name="pitchId" value={p.id} />
                {@render pitchFields(p)}
                <div class="flex gap-2">
                  <button class="btn-primary">{i18n.t('common.save')}</button><button
                    type="button"
                    class="btn-ghost"
                    onclick={() => (editing = null)}
                  >
                    {i18n.t('common.cancel')}
                  </button>
                </div>
              </form>
            {:else}
              <div class="flex flex-wrap items-center gap-3">
                <div class="min-w-0 flex-1">
                  <p class="font-semibold">
                    {p.name}
                    {#if !p.active}<span class="chip bg-surface text-muted">
                        {i18n.t('owner.pitch.inactive')}
                      </span>{/if}
                  </p>
                  <p class="text-sm text-muted">
                    {p.format} · {i18n.t(`surface.${p.surface}`)} · {money(
                      p.pricePerHourCents,
                      i18n.locale,
                    )}/{i18n.t('common.hour')} · {i18n.t('common.minutes', { n: p.slotMinutes })}
                  </p>
                </div>
                <button
                  type="button"
                  class="btn-secondary px-3 py-2"
                  onclick={() => (editing = p.id)}
                >
                  <Icon name="edit" size={16} />{i18n.t('common.edit')}
                </button>
                <form method="POST" action={actionUrl(page.url, 'deletePitch')} use:enhance>
                  <input type="hidden" name="pitchId" value={p.id} />
                  <button class="btn-ghost px-2 text-red-700" aria-label={i18n.t('common.delete')}>
                    <Icon name="trash" size={18} />
                  </button>
                </form>
              </div>
            {/if}
          </div>
        {/each}
        {#if adding || v.pitches.length === 0}
          <form
            method="POST"
            action={actionUrl(page.url, 'addPitch')}
            use:enhance={done}
            class="card flex flex-col gap-3 p-5"
          >
            <h2 class="h2">{i18n.t('owner.pitch.add')}</h2>
            {#if which === 'addPitch'}<FormMessage {form} />{/if}
            {@render pitchFields(null)}
            <div class="flex gap-2">
              <button class="btn-primary">
                {i18n.t('owner.pitch.add')}
              </button>{#if v.pitches.length}<button
                  type="button"
                  class="btn-ghost"
                  onclick={() => (adding = false)}
                >
                  {i18n.t('common.cancel')}
                </button>{/if}
            </div>
          </form>
        {:else}
          <button type="button" class="btn-secondary self-start" onclick={() => (adding = true)}>
            <Icon name="plus" size={18} />{i18n.t('owner.pitch.add')}
          </button>
        {/if}
      </div>
    {:else if data.tab === 'hours'}
      <form
        method="POST"
        action={actionUrl(page.url, 'hours')}
        use:enhance={keep}
        class="card flex flex-col gap-4 p-6"
      >
        <p class="text-sm text-muted">{i18n.t('owner.hours.hint')}</p>
        {#if which === 'hours'}<FormMessage {form} success={i18n.t('common.saved')} />{/if}
        <ul class="divide-y divide-line">
          {#each days as wd (wd)}
            {@const h = hoursFor(wd)}
            <li class="flex flex-wrap items-center gap-3 py-3">
              <label class="flex min-h-10 w-full items-center gap-2 font-medium sm:w-36">
                <input
                  type="checkbox"
                  name="open{wd}"
                  checked={!!h || v.hours.length === 0}
                />{weekdayName(wd, i18n.locale)}
              </label>
              <input
                class="input min-w-0 flex-1 sm:w-32 sm:flex-none"
                type="time"
                name="opens{wd}"
                value={h?.opensAt ?? '09:00'}
                step="1800"
                aria-label={i18n.t('owner.hours.opens')}
              />
              <span class="text-muted">–</span>
              <input
                class="input min-w-0 flex-1 sm:w-32 sm:flex-none"
                type="time"
                name="closes{wd}"
                value={h ? (h.closesAt === '24:00' ? '00:00' : h.closesAt) : '00:00'}
                step="1800"
                aria-label={i18n.t('owner.hours.closes')}
              />
            </li>
          {/each}
        </ul>
        <p class="text-xs text-muted">{i18n.t('owner.hours.midnight')}</p>
        <button class="btn-primary self-start">{i18n.t('common.save')}</button>
      </form>
    {:else if data.tab === 'photos'}
      <div class="card p-6">
        {#if which === 'photos' || (form && 'fields' in form && form.fields && 'file' in form.fields)}<div
            class="mb-4"
          >
            <FormMessage {form} success={i18n.t('common.saved')} />
          </div>{/if}
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {#each v.photos as ph, i (ph.id)}
            <li class="group relative aspect-[4/3] overflow-hidden rounded-xl bg-surface">
              <img src={ph.url} alt="" class="h-full w-full object-cover" loading="lazy" />
              {#if i === 0}<span class="chip absolute start-2 top-2 bg-white/90">
                  {i18n.t('owner.photos.cover')}
                </span>{/if}
              <form
                method="POST"
                action={actionUrl(page.url, 'deletePhoto')}
                use:enhance
                class="absolute end-2 top-2"
              >
                <input type="hidden" name="photoId" value={ph.id} />
                <button
                  class="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-red-700 shadow"
                  aria-label={i18n.t('common.delete')}
                >
                  <Icon name="trash" size={16} />
                </button>
              </form>
            </li>
          {/each}
        </ul>
        {#if v.photos.length < 12}
          <form
            method="POST"
            action={actionUrl(page.url, 'upload')}
            enctype="multipart/form-data"
            use:enhance
            class="mt-5 flex flex-wrap items-center gap-3"
          >
            <input
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp"
              required
              aria-label={i18n.t('owner.tab.photos')}
              class="max-w-full py-2.5 text-sm"
            />
            <button class="btn-secondary">
              <Icon name="image" size={18} />{i18n.t('settings.upload')}
            </button>
            <p class="w-full text-xs text-muted">
              {i18n.t('owner.photos.hint', { n: 12 - v.photos.length })}
            </p>
          </form>
        {/if}
      </div>
    {:else if data.tab === 'closures'}
      <div class="flex flex-col gap-4">
        <p class="text-sm text-muted">{i18n.t('owner.closures.hint')}</p>
        {#if data.closures.length}
          <ul class="card divide-y divide-line">
            {#each data.closures as c (c.id)}
              <li class="flex items-center gap-3 p-4">
                <span class="min-w-0 flex-1">
                  <span class="block font-medium">
                    {dateTime(c.startsAt, i18n.locale)} → {dateTime(c.endsAt, i18n.locale)}
                  </span>
                  <span class="block text-sm text-muted">
                    {c.pitchName}{c.reason ? ` · ${c.reason}` : ''}
                  </span>
                </span>
                <form method="POST" action={actionUrl(page.url, 'deleteClosure')} use:enhance>
                  <input type="hidden" name="pitchId" value={c.pitchId} /><input
                    type="hidden"
                    name="closureId"
                    value={c.id}
                  />
                  <button class="btn-ghost px-2" aria-label={i18n.t('common.delete')}>
                    <Icon name="trash" size={18} />
                  </button>
                </form>
              </li>
            {/each}
          </ul>
        {/if}
        {#if v.pitches.length}
          <form
            method="POST"
            action={actionUrl(page.url, 'addClosure')}
            use:enhance
            class="card grid gap-3 p-5 sm:grid-cols-2"
          >
            <h2 class="h2 sm:col-span-2">{i18n.t('owner.closures.add')}</h2>
            {#if which === 'closure'}<div class="sm:col-span-2">
                <FormMessage {form} success={i18n.t('common.saved')} />
              </div>{/if}
            <div class="sm:col-span-2">
              <label class="label" for="cp">{i18n.t('booking.pitch')}</label>
              <select class="input" id="cp" name="pitchId">
                {#if v.pitches.length > 1}<option value="all">
                    {i18n.t('owner.closures.allPitches')}
                  </option>{/if}
                {#each v.pitches as p (p.id)}<option value={p.id}>{p.name}</option>{/each}
              </select>
              {#each v.pitches as p (p.id)}<input
                  type="hidden"
                  name="allPitches"
                  value={p.id}
                />{/each}
            </div>
            <div>
              <label class="label" for="cs">{i18n.t('owner.closures.from')}</label><input
                class="input"
                type="datetime-local"
                id="cs"
                name="startsAt"
                required
              /><FieldError {form} name="startsAt" />
            </div>
            <div>
              <label class="label" for="ce">{i18n.t('owner.closures.to')}</label><input
                class="input"
                type="datetime-local"
                id="ce"
                name="endsAt"
                required
              /><FieldError {form} name="endsAt" />
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="cr">{i18n.t('owner.closures.reason')}</label><input
                class="input"
                id="cr"
                name="reason"
                maxlength="200"
                placeholder={i18n.t('owner.closures.reasonPlaceholder')}
              />
            </div>
            <button class="btn-primary self-start">{i18n.t('owner.closures.add')}</button>
          </form>
        {/if}
      </div>
    {/if}
  </div>
</div>
