<script lang="ts">
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';
  import Shell, { type Section } from '#lib/components/workspace/Shell.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, children }: LayoutProps = $props();
  const i18n = useI18n();
  const isAdmin = $derived(data.user?.role === 'admin');
  // An admin who opens someone else's venue is still at work in the admin panel.
  const venue = $derived(page.data.venue as { ownerId: string } | undefined);
  const administrating = $derived(
    isAdmin &&
      (page.url.pathname.startsWith('/admin') || (venue && venue.ownerId !== data.user?.id)),
  );

  const admin = $derived<Section[]>([
    { href: '/admin', label: i18n.t('workspace.overview'), icon: 'chart' },
    { href: '/admin/people', label: i18n.t('admin.people'), icon: 'users' },
    { href: '/admin/venues', label: i18n.t('admin.venues'), icon: 'building' },
    {
      href: '/admin/bookings',
      label: i18n.t('owner.bookings'),
      icon: 'calendar',
      count: page.data.overview?.refundsDue,
    },
    { href: '/admin/games', label: i18n.t('nav.games'), icon: 'ball' },
    { href: '/admin/groups', label: i18n.t('nav.groups'), icon: 'group' },
    { href: '/admin/cities', label: i18n.t('admin.cities'), icon: 'map' },
    { href: '/admin/activity', label: i18n.t('admin.activity'), icon: 'list' },
  ]);
  const owner = $derived<Section[]>([
    { href: '/owner', label: i18n.t('workspace.overview'), icon: 'chart' },
    { href: '/owner/bookings', label: i18n.t('owner.bookings'), icon: 'calendar' },
    { href: '/owner/venues', label: i18n.t('owner.venues'), icon: 'building' },
  ]);
  const links = $derived<Section[]>([
    ...(administrating
      ? [{ href: '/owner', label: i18n.t('nav.owner'), icon: 'building' as const }]
      : isAdmin
        ? [{ href: '/admin', label: i18n.t('admin.title'), icon: 'shield' as const }]
        : []),
    {
      href: '/notifications',
      label: i18n.t('nav.notifications'),
      icon: 'bell',
      count: data.unread,
    },
    { href: '/settings', label: i18n.t('nav.settings'), icon: 'settings' },
    { href: '/', label: i18n.t('workspace.site'), icon: 'globe' },
  ]);
</script>

<Shell
  title={i18n.t(administrating ? 'admin.title' : 'nav.owner')}
  sections={administrating ? admin : owner}
  {links}
>
  {@render children()}
</Shell>
