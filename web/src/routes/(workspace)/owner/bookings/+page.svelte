<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { actionUrl } from '#lib/actions.js';
  import BookingRow from '#lib/components/BookingRow.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Pager from '#lib/components/workspace/Pager.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const q = $derived(page.url.searchParams);
  const started = (iso: string) => new Date(iso) < new Date();
</script>

<PageHead title={i18n.t('owner.bookings')} />
<form method="GET" class="filters mt-4">
  <select
    name="venue"
    class="input"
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
    class="input"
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
    class="input"
    value={data.date ?? ''}
    aria-label={i18n.t('booking.date')}
    onchange={(e) => e.currentTarget.form?.requestSubmit()}
  />
  <label class="check">
    <input
      type="checkbox"
      name="past"
      value="1"
      checked={q.has('past')}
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
            <button name="status" value="completed" class="btn-secondary px-3 text-xs">
              <Icon name="check" size={14} />{i18n.t('owner.markCompleted')}
            </button>
            <button name="status" value="no_show" class="btn-ghost px-3 text-xs text-red-700">
              {i18n.t('owner.markNoShow')}
            </button>
          </form>
        {/if}
      </div>
    {/each}
    <Pager {...data.query} nextOffset={data.page.nextOffset} />
  {/if}
</div>
