<script lang="ts">
  import type { PageProps } from './$types';
  import GameCard from '#lib/components/GameCard.svelte';
  import Icon, { type IconName } from '#lib/components/Icon.svelte';
  import VenueCard from '#lib/components/VenueCard.svelte';
  import { cityName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const features: { icon: IconName; key: string }[] = [
    { icon: 'ball', key: 'games' },
    { icon: 'calendar', key: 'book' },
    { icon: 'group', key: 'groups' },
  ];
</script>

<section class="relative isolate overflow-hidden bg-pitch-950 text-white">
  <!-- Mowing stripes and a soft floodlight glow, drawn in CSS so the hero costs no image. -->
  <div
    class="absolute inset-0 -z-10 opacity-[0.05]"
    style="background-image: repeating-linear-gradient(90deg, #fff 0 64px, transparent 64px 128px)"
    aria-hidden="true"
  ></div>
  <div
    class="absolute -top-40 end-[-10rem] -z-10 h-[32rem] w-[32rem] rounded-full bg-pitch-500/30 blur-3xl"
    aria-hidden="true"
  ></div>
  <div
    class="absolute -bottom-48 start-[-8rem] -z-10 h-[28rem] w-[28rem] rounded-full bg-lime-400/15 blur-3xl"
    aria-hidden="true"
  ></div>
  <div class="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
    <span class="chip bg-lime-300/15 text-lime-200 ring-1 ring-lime-300/30">
      <Icon name="pin" size={14} />{data.city
        ? cityName(data.city, i18n.locale)
        : i18n.t('home.cities', { n: data.cityCount })}
    </span>
    <h1 class="mt-5 max-w-2xl text-4xl leading-[1.08] font-extrabold sm:text-6xl">
      {i18n.t('home.hero.title')}
    </h1>
    <p class="mt-5 max-w-xl text-lg text-pitch-100/90">{i18n.t('home.hero.subtitle')}</p>
    <div class="mt-9 flex flex-wrap gap-3">
      <a
        href="/games"
        class="btn bg-lime-300 text-pitch-950 shadow-raised hover:bg-lime-200 active:bg-lime-400"
      >
        <Icon name="ball" />{i18n.t('home.cta.findGame')}
      </a>
      <a href="/venues" class="btn border border-white/30 text-white hover:bg-white/10">
        <Icon name="pitch" />{i18n.t('home.cta.bookPitch')}
      </a>
    </div>
  </div>
</section>

<div class="page flex flex-col gap-12 pt-10">
  <section>
    <div class="mb-4 flex items-end justify-between gap-4">
      <h2 class="text-xl font-extrabold sm:text-2xl">{i18n.t('home.upcoming')}</h2>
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
      <h2 class="text-xl font-extrabold sm:text-2xl">{i18n.t('home.venues')}</h2>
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
          class="flex h-11 w-11 items-center justify-center rounded-2xl bg-pitch-50 text-pitch-700 ring-1 ring-pitch-100"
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
      <h2 class="text-xl font-extrabold sm:text-2xl">{i18n.t('home.owners.title')}</h2>
      <p class="mt-1 max-w-xl text-muted">{i18n.t('home.owners.text')}</p>
    </div>
    <a href={data.user ? '/owner' : '/register?role=owner'} class="btn-primary">
      <Icon name="building" />{i18n.t('home.owners.cta')}
    </a>
  </section>
</div>
