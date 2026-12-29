<script lang="ts">
  import type { PageProps } from './$types';
  import type { AdminStats } from '#lib/api/types.js';
  import Icon, { type IconName } from '#lib/components/Icon.svelte';
  import DaysChart from '#lib/components/workspace/DaysChart.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Stat from '#lib/components/workspace/Stat.svelte';
  import { money } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const o = $derived(data.overview);
  const now = $derived(o.lastThirtyDays);
  const before = $derived(o.thirtyBefore);
  const amount = (cents: number) => money(cents, i18n.locale);
  const was = (value: string | number) => i18n.t('admin.before', { value });

  const waiting = $derived(
    [
      {
        n: o.refundsDue,
        icon: 'undo' as IconName,
        text: i18n.t('admin.waiting.refunds', { n: o.refundsDue }),
        href: '/admin/bookings?refundDue=1',
      },
      {
        n: o.newVenues,
        icon: 'building' as IconName,
        text: i18n.t('admin.waiting.venues', { n: o.newVenues }),
        href: '/admin/venues?status=published',
      },
    ].filter(({ n }) => n > 0),
  );
  const totals: { key: keyof AdminStats; href: string }[] = [
    { key: 'users', href: '/admin/people' },
    { key: 'owners', href: '/admin/people?role=owner' },
    { key: 'venues', href: '/admin/venues' },
    { key: 'games', href: '/admin/games' },
    { key: 'bookings', href: '/admin/bookings' },
    { key: 'groups', href: '/admin/groups' },
  ];
</script>

<PageHead title={i18n.t('workspace.overview')} />

<section class="mt-6" aria-labelledby="waiting">
  <h2 id="waiting" class="h2">{i18n.t('admin.waiting')}</h2>
  {#if waiting.length === 0}
    <p class="card mt-3 flex items-center gap-3 p-4 text-sm">
      <Icon name="check" class="text-pitch-700" />{i18n.t('admin.waiting.nothing')}
    </p>
  {:else}
    <ul class="card mt-3 divide-y divide-line overflow-hidden">
      {#each waiting as w (w.href)}
        <li>
          <a href={w.href} class="flex items-center gap-3 p-4 hover:bg-surface">
            <span class="grid h-9 w-9 place-items-center rounded-full bg-bib-100 text-bib-700">
              <Icon name={w.icon} size={18} />
            </span>
            <span class="flex-1 text-sm font-semibold">{w.text}</span>
            <Icon name="chevron" size={18} class="flip-rtl text-muted" />
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="mt-8" aria-labelledby="month">
  <h2 id="month" class="h2">{i18n.t('admin.month')}</h2>
  <dl class="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
    <Stat label={i18n.t('admin.stat.bookings')} value={now.bookings} note={was(before.bookings)} />
    <Stat
      label={i18n.t('admin.value')}
      value={amount(now.valueCents)}
      note={was(amount(before.valueCents))}
    />
    <Stat label={i18n.t('admin.stat.games')} value={now.games} note={was(before.games)} />
    <Stat label={i18n.t('admin.newUsers')} value={now.users} note={was(before.users)} />
  </dl>
  <div class="mt-3"><DaysChart days={o.days} /></div>
</section>

<section class="mt-8" aria-labelledby="totals">
  <h2 id="totals" class="h2">{i18n.t('admin.totals')}</h2>
  <ul class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
    {#each totals as { key, href } (key)}
      <li>
        <a {href} class="card flex h-full flex-col p-4 hover:border-pitch-600">
          <span class="text-sm text-muted">{i18n.t(`admin.stat.${key}`)}</span>
          <span class="font-display tabular mt-1 text-xl font-extrabold">{o.totals[key]}</span>
        </a>
      </li>
    {/each}
  </ul>
</section>
