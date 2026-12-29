<script lang="ts">
  import '@fontsource-variable/archivo/standard.css';
  import '@fontsource-variable/cairo';
  import '../app.css';
  import { onNavigate } from '$app/navigation';
  import { navigating, page } from '$app/state';
  import type { LayoutProps } from './$types';
  import { provideI18n } from '#lib/i18n/index.js';

  let { data, children }: LayoutProps = $props();
  const i18n = provideI18n(() => data.locale);

  // Between two pages, not when a filter changes the same one.
  onNavigate((navigation) => {
    if (
      !document.startViewTransition ||
      navigation.from?.url.pathname === navigation.to?.url.pathname
    )
      return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return new Promise((resolve) => {
      document.startViewTransition(async () => {
        resolve();
        await navigation.complete;
      });
    });
  });
</script>

<svelte:head>
  <title>{i18n.t('app.name')}</title>
  <meta name="description" content={i18n.t('app.tagline')} />
  <meta property="og:site_name" content={i18n.t('app.name')} />
  <meta property="og:description" content={i18n.t('app.tagline')} />
  <meta property="og:image" content="{page.url.origin}/social.png" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<a
  href="#main"
  class="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2"
>
  {i18n.t('common.skipToContent')}
</a>

{#if navigating.to}<div class="loading-line" aria-hidden="true"></div>{/if}

{@render children()}
