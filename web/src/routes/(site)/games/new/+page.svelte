<script lang="ts">
  import { untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { cityCentre } from '#lib/cities.js';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import MapView from '#lib/components/MapView.svelte';
  import { cityName, dateTime, localInput } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const v = $derived((form?.values ?? {}) as Record<string, string>);
  let source = $state<'free' | 'venue' | 'booking'>(
    untrack(() =>
      data.bookingId ? 'booking' : data.venue ? 'venue' : data.bookings.length ? 'booking' : 'free',
    ),
  );
  let visibility = $state(untrack(() => (data.groupId ? 'group' : 'public')));
  let pick = $state<{ lat: number; lng: number }>(
    untrack(() => cityCentre(data.cities, page.data.user?.cityId)),
  );
  let format = $state('5v5');
  const players: Record<string, number> = {
    '5v5': 10,
    '6v6': 12,
    '7v7': 14,
    '8v8': 16,
    '11v11': 22,
  };
  const defaultStart = localInput(new Date(Date.now() + 26 * 3600_000)).slice(0, 11) + '20:00';
  let busy = $state(false);
  const cityLabel = (c: (typeof data.cities)[number]) => cityName(c, i18n.locale);
</script>

<svelte:head><title>{i18n.t('game.new.title')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-3xl">
  <h1 class="h1">{i18n.t('game.new.title')}</h1>
  <p class="mt-1 text-muted">{i18n.t('game.new.subtitle')}</p>

  <form
    method="POST"
    class="mt-6 flex flex-col gap-6"
    use:enhance={() => {
      busy = true;
      return async ({ update }) => {
        await update({ reset: false });
        busy = false;
      };
    }}
  >
    <FormMessage {form} />
    <section class="card flex flex-col gap-4 p-6">
      <h2 class="h2">{i18n.t('game.new.where')}</h2>
      <div class="grid gap-2 sm:grid-cols-3" role="radiogroup">
        {#each [['booking', data.bookings.length > 0], ['venue', !!data.venue], ['free', true]] as const as [s, enabled] (s)}
          {#if enabled}
            <label
              class="cursor-pointer rounded-xl border p-3 text-sm {source === s
                ? 'border-pitch-600 bg-pitch-50'
                : 'border-line'}"
            >
              <input type="radio" name="source" value={s} bind:group={source} class="sr-only" />
              <span class="font-semibold">{i18n.t(`game.new.source.${s}`)}</span>
            </label>
          {/if}
        {/each}
      </div>
      {#if source === 'free' && !data.venue}
        <p class="text-xs text-muted">
          {i18n.t('game.new.venueHint')}
          <a class="font-medium text-pitch-700" href="/venues">{i18n.t('nav.venues')}</a>
        </p>
      {/if}

      {#if source === 'booking'}
        <div>
          <label class="label" for="bookingId">{i18n.t('game.new.booking')}</label>
          <select class="input" id="bookingId" name="bookingId">
            {#each data.bookings as b (b.id)}
              <option value={b.id} selected={b.id === data.bookingId}>
                {dateTime(b.startsAt, i18n.locale)} · {b.venueName} · {b.pitchName} ({b.pitchFormat})
              </option>
            {/each}
          </select>
          <FieldError {form} name="bookingId" />
        </div>
      {:else if source === 'venue' && data.venue}
        <input type="hidden" name="venueId" value={data.venue.id} />
        <p class="rounded-xl bg-surface p-3 text-sm">
          <span class="font-semibold">{data.venue.name}</span><br />{data.venue.address}
        </p>
      {:else}
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="locationName">{i18n.t('game.locationName')}</label>
            <input
              class="input"
              id="locationName"
              name="locationName"
              required
              maxlength="120"
              value={v.locationName ?? ''}
              placeholder={i18n.t('game.locationPlaceholder')}
              aria-invalid={!!form?.fields?.locationName}
            />
            <FieldError {form} name="locationName" />
          </div>
          <div>
            <label class="label" for="cityId">{i18n.t('auth.city')}</label>
            <select class="input" id="cityId" name="cityId">
              {#each data.cities as c (c.id)}<option value={c.id}>{cityLabel(c)}</option>{/each}
            </select>
          </div>
        </div>
        <input type="hidden" name="lat" value={pick.lat} />
        <input type="hidden" name="lng" value={pick.lng} />
        <MapView styleUrl={page.data.mapStyle} bind:pick class="h-72" zoom={13} />
        <FieldError {form} name="lat" />
      {/if}
    </section>

    {#if source !== 'booking'}
      <section class="card grid gap-4 p-6 sm:grid-cols-3">
        <h2 class="h2 sm:col-span-3">{i18n.t('game.new.when')}</h2>
        <div class="sm:col-span-2">
          <label class="label" for="startsAt">{i18n.t('game.startsAt')}</label>
          <input
            class="input"
            type="datetime-local"
            id="startsAt"
            name="startsAt"
            required
            value={v.startsAt ?? defaultStart}
            aria-invalid={!!form?.fields?.startsAt}
          />
          <FieldError {form} name="startsAt" />
        </div>
        <div>
          <label class="label" for="durationMinutes">{i18n.t('game.duration')}</label>
          <select class="input" id="durationMinutes" name="durationMinutes">
            {#each [60, 90, 120] as d (d)}<option value={d}>
                {i18n.t('common.minutes', { n: d })}
              </option>{/each}
          </select>
        </div>
        <div>
          <label class="label" for="format">{i18n.t('game.format')}</label>
          <select class="input" id="format" name="format" bind:value={format}>
            {#each Object.keys(players) as f (f)}<option value={f}>{f}</option>{/each}
          </select>
        </div>
      </section>
    {/if}

    <section class="card grid gap-4 p-6 sm:grid-cols-2">
      <h2 class="h2 sm:col-span-2">{i18n.t('game.new.details')}</h2>
      <div class="sm:col-span-2">
        <label class="label" for="title">{i18n.t('game.titleField')}</label>
        <input
          class="input"
          id="title"
          name="title"
          required
          minlength="3"
          maxlength="80"
          value={v.title ?? ''}
          placeholder={i18n.t('game.titlePlaceholder')}
          aria-invalid={!!form?.fields?.title}
        />
        <FieldError {form} name="title" />
      </div>
      <div>
        <label class="label" for="skillLevel">{i18n.t('game.level')}</label>
        <select class="input" id="skillLevel" name="skillLevel">
          {#each ['any', 'beginner', 'intermediate', 'advanced', 'competitive'] as l (l)}<option
              value={l}
            >
              {i18n.t(`skill.${l}`)}
            </option>{/each}
        </select>
      </div>
      <div>
        <label class="label" for="maxPlayers">{i18n.t('game.maxPlayers')}</label>
        <input
          class="input"
          type="number"
          inputmode="numeric"
          id="maxPlayers"
          name="maxPlayers"
          min="2"
          max="30"
          value={v.maxPlayers ?? players[format]}
        />
        <FieldError {form} name="maxPlayers" />
      </div>
      <div>
        <label class="label" for="price">{i18n.t('game.pricePerPlayer')}</label>
        <input
          class="input"
          type="number"
          inputmode="numeric"
          id="price"
          name="price"
          min="0"
          step="1"
          value={v.price ?? '0'}
        />
      </div>
      <div>
        <label class="label" for="visibility">{i18n.t('game.visibility')}</label>
        <select class="input" id="visibility" name="visibility" bind:value={visibility}>
          <option value="public">{i18n.t('visibility.public')}</option>
          {#if data.groups.length}<option value="group">{i18n.t('visibility.group')}</option>{/if}
          <option value="private">{i18n.t('visibility.private')}</option>
        </select>
        <p class="mt-1 text-xs text-muted">{i18n.t(`visibility.${visibility}.hint`)}</p>
      </div>
      {#if visibility === 'group'}
        <div class="sm:col-span-2">
          <label class="label" for="groupId">{i18n.t('game.group')}</label>
          <select class="input" id="groupId" name="groupId">
            {#each data.groups as gr (gr.id)}<option
                value={gr.id}
                selected={gr.id === data.groupId}
              >
                {gr.name}
              </option>{/each}
          </select>
        </div>
      {/if}
      <div class="sm:col-span-2">
        <label class="label" for="description">
          {i18n.t('game.description')}
          <span class="font-normal text-muted">({i18n.t('common.optional')})</span>
        </label>
        <textarea class="input min-h-24" id="description" name="description" maxlength="1000"
          >{v.description ?? ''}</textarea
        >
      </div>
    </section>

    <div class="flex justify-end gap-2">
      <a href="/games" class="btn-secondary">{i18n.t('common.cancel')}</a>
      <button class="btn-primary" disabled={busy}>{i18n.t('game.create')}</button>
    </div>
  </form>
</div>
