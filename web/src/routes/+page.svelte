<script lang="ts">
  import type { PageProps } from './$types';
  import GameCard from '#lib/components/GameCard.svelte';
  import Icon, { type IconName } from '#lib/components/Icon.svelte';
  import VenueCard from '#lib/components/VenueCard.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const features: { icon: IconName; key: string }[] = [
    { icon: 'ball', key: 'games' },
    { icon: 'calendar', key: 'book' },
    { icon: 'group', key: 'groups' },
  ];
</script>

<section class="relative overflow-hidden bg-pitch-900 text-white">
  <div
    class="absolute inset-0 opacity-20"
    style="background-image: repeating-linear-gradient(90deg, transparent 0 79px, rgb(255 255 255 / .35) 79px 80px)"
    aria-hidden="true"
  ></div>
  <div class="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
    <span class="chip bg-white/10 text-white">
      <Icon name="pin" size={14} />{i18n.t('home.city')}
    </span>
    <h1 class="mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
      {i18n.t('home.hero.title')}
    </h1>
    <p class="mt-4 max-w-xl text-lg text-pitch-100">{i18n.t('home.hero.subtitle')}</p>
    <div class="mt-8 flex flex-wrap gap-3">
      <a href="/games" class="btn bg-white text-pitch-900 hover:bg-pitch-50">
        <Icon name="ball" />{i18n.t('home.cta.findGame')}
      </a>
      <a href="/venues" class="btn border border-white/40 text-white hover:bg-white/10">
        <Icon name="pitch" />{i18n.t('home.cta.bookPitch')}
      </a>
    </div>
  </div>
</section>

<div class="page flex flex-col gap-12 pt-10">
  <section>
    <div class="mb-4 flex items-end justify-between gap-4">
      <h2 class="text-xl font-bold">{i18n.t('home.upcoming')}</h2>
      <a href="/games" class="text-sm font-semibold text-pitch-700">{i18n.t('common.seeAll')}</a>
    </div>
    {#if data.games.length}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each data.games as game (game.id)}<GameCard {game} />{/each}
      </div>
    {:else}
      <div class="card flex flex-col items-center gap-3 p-8 text-center">
        <p class="font-semibold">{i18n.t('games.empty')}</p>
        <a href="/games/new" class="btn-primary"><Icon name="plus" />{i18n.t('games.new')}</a>
      </div>
    {/if}
  </section>

  <section>
    <div class="mb-4 flex items-end justify-between gap-4">
      <h2 class="text-xl font-bold">{i18n.t('home.venues')}</h2>
      <a href="/venues" class="text-sm font-semibold text-pitch-700">{i18n.t('common.seeAll')}</a>
    </div>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each data.venues as venue (venue.id)}<VenueCard {venue} />{/each}
    </div>
  </section>

  <section class="grid gap-4 md:grid-cols-3">
    {#each features as f (f.key)}
      <div class="card p-6">
        <span
          class="flex h-10 w-10 items-center justify-center rounded-xl bg-pitch-50 text-pitch-700"
        >
          <Icon name={f.icon} />
        </span>
        <h3 class="mt-4 font-semibold">{i18n.t(`home.feature.${f.key}.title`)}</h3>
        <p class="mt-1 text-sm text-muted">{i18n.t(`home.feature.${f.key}.text`)}</p>
      </div>
    {/each}
  </section>

  <section
    class="card flex flex-col items-start gap-4 bg-gradient-to-br from-white to-pitch-50 p-8 md:flex-row md:items-center md:justify-between"
  >
    <div>
      <h2 class="text-xl font-bold">{i18n.t('home.owners.title')}</h2>
      <p class="mt-1 max-w-xl text-muted">{i18n.t('home.owners.text')}</p>
    </div>
    <a href={data.user ? '/owner' : '/register?role=owner'} class="btn-primary">
      <Icon name="building" />{i18n.t('home.owners.cta')}
    </a>
  </section>
</div>
