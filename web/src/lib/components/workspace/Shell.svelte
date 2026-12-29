<!-- The frame of the pages where people work: the venue owner's space and the admin panel. The
     sections are a sidebar on wide screens and a row that scrolls sideways on phones. -->
<script lang="ts" module>
  import type { IconName } from '../Icon.svelte';

  export interface Section {
    href: string;
    label: string;
    icon: IconName;
    /** Things that wait on that page. */
    count?: number;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { useI18n } from '#lib/i18n/index.js';
  import Icon from '../Icon.svelte';
  import LanguageMenu from '../LanguageMenu.svelte';

  let {
    title,
    sections,
    links = [],
    children,
  }: {
    title: string;
    /** The first one is the overview, and only current on its own page. */
    sections: Section[];
    /** Ways out: another space, or the site that players see. */
    links?: Section[];
    children: Snippet;
  } = $props();
  const i18n = useI18n();
  const path = $derived(page.url.pathname);
  const current = $derived(
    sections.find((s, i) => path === s.href || (i > 0 && path.startsWith(`${s.href}/`))),
  );
  let row: HTMLElement;

  // On a phone, keep the section one is in within sight.
  $effect(() => {
    if (current)
      row
        .querySelector('[aria-current]')
        ?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  });
</script>

{#snippet item(s: Section, active = false)}
  <a
    href={s.href}
    aria-current={active ? 'page' : undefined}
    class="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition {active
      ? 'bg-white/15 text-white'
      : 'text-white/75 hover:bg-white/10 hover:text-white'}"
  >
    <Icon name={s.icon} size={20} class={active ? 'text-bib-400' : ''} />
    {s.label}
    {#if s.count}
      <span
        class="ms-auto min-w-5 rounded-full bg-bib-400 px-1.5 text-center text-xs leading-5 font-bold text-pitch-950"
      >
        {s.count > 99 ? '99+' : s.count}
      </span>
    {/if}
  </a>
{/snippet}

<div class="flex-1 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
  <header
    class="bar-top sticky top-0 z-30 bg-pitch-950 text-white [--color-pitch-600:var(--color-bib-400)] lg:flex lg:h-dvh lg:flex-col"
  >
    <div class="flex h-14 items-center gap-2 px-4 lg:h-auto lg:px-5 lg:pt-6 lg:pb-5">
      <a href={sections[0]!.href} class="flex min-w-0 items-center gap-2.5">
        <img src="/favicon.svg" alt="" width="34" height="34" />
        <span class="min-w-0 leading-tight">
          <span class="font-display block truncate text-base font-extrabold">{title}</span>
          <span class="block truncate text-xs text-white/70">{i18n.t('app.name')}</span>
        </span>
      </a>
      <div class="ms-auto flex items-center lg:hidden"><LanguageMenu dark /></div>
    </div>
    <nav
      bind:this={row}
      aria-label={title}
      class="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-y-auto lg:pb-3"
    >
      {#each sections as s (s.href)}{@render item(s, s === current)}{/each}
      <span class="contents lg:hidden">
        {#each links as s (s.href)}{@render item(s)}{/each}
      </span>
    </nav>
    <div class="mt-auto hidden flex-col gap-1 border-t border-white/10 p-3 lg:flex">
      {#each links as s (s.href)}{@render item(s)}{/each}
      <div class="flex items-center">
        <LanguageMenu dark up />
        <form method="POST" action="/logout" class="ms-auto">
          <button class="btn text-white/80 hover:bg-white/10 hover:text-white">
            <Icon name="logout" size={20} class="flip-rtl" />{i18n.t('nav.logout')}
          </button>
        </form>
      </div>
    </div>
  </header>
  <main id="main" class="mx-auto w-full max-w-5xl px-4 pt-5 pb-10 sm:px-6 lg:py-8">
    {@render children()}
  </main>
</div>
