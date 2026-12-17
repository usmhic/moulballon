<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { actionUrl } from '#lib/actions.js';
  import BookingRow from '#lib/components/BookingRow.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const q = $derived(page.url.searchParams);
  const nextHref = $derived.by(() => {
    if (data.page.nextOffset == null) return null;
    const u = new URL(page.url.href);
    u.searchParams.set('offset', String(data.page.nextOffset));
    return u.pathname + u.search;
  });
  const started = (iso: string) => new Date(iso) < new Date();
</script>

<svelte:head><title>{i18n.t('owner.bookings')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-4xl">
  <a href="/owner" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('owner.title')}
  </a>
  <h1 class="h1">{i18n.t('owner.bookings')}</h1>

  <form method="GET" class="mt-4 flex flex-wrap gap-2">
    <select
      name="venue"
      class="input w-auto"
      aria-label={i18n.t('nav.venues')}
      onchange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      <option value="">{i18n.t('owner.allVenues')}</option>
      {#each data.venues as v (v.id)}<option value={v.id} selected={q.get('venue') === v.id}>
          {v.name}
        </option>{/each}
    </select>
    <select
      name="status"
      class="input w-auto"
      aria-label={i18n.t('owner.status')}
      onchange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      <option value="">{i18n.t('owner.anyStatus')}</option>
      {#each data.statuses as s (s)}<option value={s} selected={q.get('status') === s}>
          {i18n.t(`bookingStatus.${s}`)}
        </option>{/each}
    </select>
    <input
      type="date"
      name="date"
      class="input w-auto"
      value={data.date ?? ''}
      aria-label={i18n.t('booking.date')}
      onchange={(e) => e.currentTarget.form?.requestSubmit()}
    />
    <label class="flex items-center gap-2 px-2 text-sm">
      <input
        type="checkbox"
        name="past"
        value="1"
        checked={q.has('past')}
        class="h-4 w-4 accent-pitch-700"
        onchange={(e) => e.currentTarget.form?.requestSubmit()}
      />{i18n.t('common.past')}
    </label>
    <noscript><button class="btn-secondary">{i18n.t('common.search')}</button></noscript>
  </form>

  <div class="mt-4"><FormMessage {form} /></div>
  <div class="mt-4 flex flex-col gap-3">
    {#if data.page.items.length === 0}
      <EmptyState icon="calendar" title={i18n.t('owner.noBookings')} />
    {:else}
      {#each data.page.items as b (b.id)}
        <div class="flex flex-col gap-2">
          <BookingRow booking={b} href="/bookings/{b.id}" showBooker />
          {#if b.status === 'confirmed' && started(b.startsAt)}
            <form
              method="POST"
              action={actionUrl(page.url, 'mark')}
              use:enhance
              class="flex justify-end gap-2"
            >
              <input type="hidden" name="id" value={b.id} />
              <button name="status" value="completed" class="btn-secondary px-3 py-1.5 text-xs">
                <Icon name="check" size={14} />{i18n.t('owner.markCompleted')}
              </button>
              <button
                name="status"
                value="no_show"
                class="btn-ghost px-3 py-1.5 text-xs text-red-700"
              >
                {i18n.t('owner.markNoShow')}
              </button>
            </form>
          {/if}
        </div>
      {/each}
      {#if nextHref}<div class="mt-3 flex justify-center">
          <a href={nextHref} class="btn-secondary">{i18n.t('common.loadMore')}</a>
        </div>{/if}
    {/if}
  </div>
</div>
