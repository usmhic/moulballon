<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FieldError from '#lib/components/FieldError.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import { localInput } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const g = $derived(data.game);
</script>

<svelte:head><title>{i18n.t('game.edit')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-2xl">
  <h1 class="h1">{i18n.t('game.edit')}</h1>
  <form method="POST" use:enhance class="card mt-6 grid gap-4 p-6 sm:grid-cols-2">
    <div class="sm:col-span-2"><FormMessage {form} /></div>
    <div class="sm:col-span-2">
      <label class="label" for="title">{i18n.t('game.titleField')}</label>
      <input
        class="input"
        id="title"
        name="title"
        required
        minlength="3"
        maxlength="80"
        value={g.title}
      />
      <FieldError {form} name="title" />
    </div>
    {#if !g.bookingId}
      <div>
        <label class="label" for="startsAt">{i18n.t('game.startsAt')}</label>
        <input
          class="input"
          type="datetime-local"
          id="startsAt"
          name="startsAt"
          value={localInput(g.startsAt)}
        />
        <FieldError {form} name="startsAt" />
      </div>
      <div>
        <label class="label" for="durationMinutes">{i18n.t('game.duration')}</label>
        <select class="input" id="durationMinutes" name="durationMinutes">
          {#each [60, 90, 120] as d (d)}<option value={d} selected={d === g.durationMinutes}>
              {i18n.t('common.minutes', { n: d })}
            </option>{/each}
        </select>
      </div>
    {/if}
    <div>
      <label class="label" for="skillLevel">{i18n.t('game.level')}</label>
      <select class="input" id="skillLevel" name="skillLevel">
        {#each ['any', 'beginner', 'intermediate', 'advanced', 'competitive'] as l (l)}
          <option value={l} selected={l === g.skillLevel}>{i18n.t(`skill.${l}`)}</option>
        {/each}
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
        min={Math.max(2, g.playersCount)}
        max="30"
        value={g.maxPlayers}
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
        value={g.pricePerPlayerCents / 100}
      />
    </div>
    <div class="sm:col-span-2">
      <label class="label" for="description">{i18n.t('game.description')}</label>
      <textarea class="input min-h-24" id="description" name="description" maxlength="1000"
        >{g.description}</textarea
      >
    </div>
    <div class="flex justify-end gap-2 sm:col-span-2">
      <a href="/games/{g.id}" class="btn-secondary">{i18n.t('common.cancel')}</a>
      <button class="btn-primary">{i18n.t('common.save')}</button>
    </div>
  </form>
</div>
