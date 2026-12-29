<!-- The frame of the pages for players and visitors: the bar on top, the tabs of a phone, the footer. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { useI18n } from '#lib/i18n/index.js';
  import { workspaceOf } from '#lib/roles.js';
  import Avatar from './Avatar.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import LanguageMenu from './LanguageMenu.svelte';

  let { children }: { children: Snippet } = $props();
  const i18n = useI18n();
  const user = $derived(page.data.user);
  const workspace = $derived(user && workspaceOf(user.role));

  type NavItem = { href: string; label: string; icon: IconName };
  const nav = $derived<NavItem[]>([
    { href: '/games', label: i18n.t('nav.games'), icon: 'ball' },
    { href: '/venues', label: i18n.t('nav.venues'), icon: 'pitch' },
    { href: '/players', label: i18n.t('nav.players'), icon: 'users' },
    { href: '/groups', label: i18n.t('nav.groups'), icon: 'group' },
    ...(workspace
      ? [{ href: workspace.href, label: i18n.t(workspace.label), icon: workspace.icon }]
      : []),
  ]);
  const mobileNav = $derived<NavItem[]>([
    { href: '/', label: i18n.t('nav.home'), icon: 'home' },
    { href: '/games', label: i18n.t('nav.games'), icon: 'ball' },
    { href: '/venues', label: i18n.t('nav.venues'), icon: 'pitch' },
    { href: '/groups', label: i18n.t('nav.groups'), icon: 'group' },
    { href: user ? '/me' : '/login', label: i18n.t('nav.me'), icon: 'user' },
  ]);
  const active = (href: string) =>
    href === '/'
      ? page.url.pathname === '/'
      : page.url.pathname === href || page.url.pathname.startsWith(href + '/');
</script>

<header class="bar-top sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
  <div class="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 lg:gap-4 sm:px-6">
    <a href="/" class="font-display flex items-center gap-2 font-extrabold text-pitch-950">
      <img src="/favicon.svg" alt="" width="34" height="34" />
      <span class="text-lg whitespace-nowrap">{i18n.t('app.name')}</span>
    </a>
    <nav class="hidden items-center md:flex lg:ms-4 lg:gap-1" aria-label={i18n.t('nav.main')}>
      {#each nav as item (item.href)}
        <a
          href={item.href}
          class="rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap lg:px-3 {active(
            item.href,
          )
            ? 'bg-pitch-50 text-pitch-800'
            : 'text-muted hover:text-ink'}"
          aria-current={active(item.href) ? 'page' : undefined}
        >
          {item.label}
        </a>
      {/each}
    </nav>
    <div class="ms-auto flex items-center gap-1">
      <LanguageMenu />
      {#if user}
        <a
          href="/notifications"
          class="btn-ghost relative px-2.5"
          aria-label={i18n.t('nav.notifications')}
        >
          <Icon name="bell" size={20} />
          {#if page.data.unread > 0}
            <span
              class="absolute end-1 top-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] leading-4 font-bold text-white"
            >
              {page.data.unread > 99 ? '99+' : page.data.unread}
            </span>
          {/if}
        </a>
        <a
          href="/me"
          class="ms-1 hidden items-center gap-2 rounded-full p-0.5 hover:bg-pitch-50 sm:flex lg:pe-3"
        >
          <Avatar name={user.displayName} url={user.avatarUrl} size={32} />
          <span class="max-w-32 truncate text-sm font-medium max-lg:sr-only">
            {user.displayName.split(' ')[0]}
          </span>
        </a>
      {:else}
        <a href="/login" class="btn-ghost hidden sm:inline-flex">{i18n.t('nav.login')}</a>
        <a href="/register" class="btn-primary">{i18n.t('nav.register')}</a>
      {/if}
    </div>
  </div>
</header>

<main id="main" class="flex-1">
  {@render children()}
</main>

<footer
  class="border-t border-line bg-white pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0"
>
  <div
    class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-4 text-sm text-muted"
  >
    <p>© {new Date().getFullYear()} {i18n.t('app.name')} · {i18n.t('footer.madeIn')}</p>
    <nav class="flex gap-4" aria-label={i18n.t('nav.footer')}>
      <a href="/about" class="py-2 hover:text-ink">{i18n.t('footer.about')}</a>
      <a href="https://github.com/usmhic/moulballon" class="py-2 hover:text-ink" rel="noopener">
        {i18n.t('footer.openSource')}
      </a>
    </nav>
  </div>
</footer>

<nav
  class="bar-tabs fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
  aria-label={i18n.t('nav.main')}
>
  <ul class="grid grid-cols-5">
    {#each mobileNav as item (item.label)}
      <li>
        <a
          href={item.href}
          class="flex flex-col items-center gap-0.5 py-2 text-xs font-medium active:bg-pitch-50 {active(
            item.href,
          )
            ? 'text-pitch-700'
            : 'text-muted'}"
          aria-current={active(item.href) ? 'page' : undefined}
        >
          <Icon name={item.icon} size={22} />
          {item.label}
        </a>
      </li>
    {/each}
  </ul>
</nav>
