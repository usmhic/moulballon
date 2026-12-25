<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { PageProps } from './$types';
  import { actionUrl } from '#lib/actions.js';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import PitchArt from '#lib/components/PitchArt.svelte';
  import MapView from '#lib/components/MapView.svelte';
  import { addDays, localDate, money, time, weekdayName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
  const v = $derived(data.venue);
  const pitch = $derived(v.pitches.find((p) => p.id === data.pitchId));
  const isManager = $derived(
    page.data.user && (page.data.user.id === v.ownerId || page.data.user.role === 'admin'),
  );
  const today = localDate();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  let selected = $state<string | null>(null);
  let slots = $state(1);
  let method = $state<'cash' | 'online'>('cash');
  let photo = $state(0);
  const chosen = $derived(data.availability?.slots.find((s) => s.startsAt === selected));
  // A booking can span up to three consecutive free slots.
  const maxSlots = $derived.by(() => {
    if (!data.availability || !selected) return 1;
    const list = data.availability.slots;
    const i = list.findIndex((s) => s.startsAt === selected);
    let n = 0;
    while (n < 3 && list[i + n]?.available) n++;
    return Math.max(1, n);
  });
  const linkFor = (params: Record<string, string>) => {
    const u = new URL(page.url.href);
    for (const [k, val] of Object.entries(params)) u.searchParams.set(k, val);
    return u.pathname + u.search;
  };
  const dayLabel = (d: string) =>
    d === today
      ? i18n.t('common.today')
      : d === addDays(today, 1)
        ? i18n.t('common.tomorrow')
        : weekdayName(new Date(`${d}T12:00:00Z`).getUTCDay(), i18n.locale, 'short');
  $effect(() => {
    // Reset the selection when the day or pitch changes.
    void data.date;
    void data.pitchId;
    selected = null;
    slots = 1;
  });
</script>

<svelte:head><title>{v.name} · {i18n.t('app.name')}</title></svelte:head>

<div class="page">
  <a href="/venues" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('nav.venues')}
  </a>

  {#if v.status !== 'published'}
    <p class="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-800">
      {i18n.t(`owner.venue.${v.status}Notice`)}
    </p>
  {/if}

  <div
    class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr]"
  >
    <!-- On phones booking comes right after the presentation, before prices, hours and the map. -->
    <section class="card overflow-hidden">
      <div
        class="relative bg-gradient-to-br from-pitch-600 to-pitch-900 {v.photos.length
          ? 'aspect-[16/9] sm:aspect-[16/7]'
          : 'h-28 sm:aspect-[16/7] sm:h-auto'}"
      >
        {#if v.photos.length}
          <img src={v.photos[photo]?.url} alt="" class="h-full w-full object-cover" />
          {#if v.photos.length > 1}
            <div class="absolute inset-x-0 bottom-0 flex justify-center">
              {#each v.photos as p, i (p.id)}
                <button
                  type="button"
                  class="flex h-9 w-8 items-center justify-center"
                  aria-label={i18n.t('venue.photo', { n: i + 1 })}
                  aria-pressed={i === photo}
                  onclick={() => (photo = i)}
                >
                  <span
                    class="h-2.5 w-2.5 rounded-full shadow {i === photo
                      ? 'bg-white'
                      : 'bg-white/50'}"
                  ></span>
                </button>
              {/each}
            </div>
          {/if}
        {:else}
          <PitchArt class="absolute inset-0 text-white/30" />
        {/if}
      </div>
      <div class="p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="h1">{v.name}</h1>
            <p class="mt-1 flex items-center gap-1.5 text-muted">
              <Icon name="pin" size={16} class="shrink-0" />{v.address}
            </p>
          </div>
          {#if isManager}<a href="/owner/venues/{v.id}" class="btn-secondary">
              <Icon name="edit" size={18} />{i18n.t('common.edit')}
            </a>{/if}
        </div>
        {#if v.description}<p dir="auto" class="mt-4 whitespace-pre-line text-sm leading-relaxed">
            {v.description}
          </p>{/if}
        {#if v.amenities.length}
          <ul class="mt-4 flex flex-wrap gap-1.5">
            {#each v.amenities as a (a)}<li class="chip bg-surface text-ink">
                {i18n.t(`amenity.${a}`)}
              </li>{/each}
          </ul>
        {/if}
        <div class="mt-5 flex flex-wrap gap-2 *:grow sm:*:grow-0">
          {#if v.phone}<a href="tel:{v.phone}" class="btn-secondary">
              <Icon name="phone" size={18} />{v.phone}
            </a>{/if}
          <a
            class="btn-secondary"
            rel="noopener"
            target="_blank"
            href="https://www.openstreetmap.org/directions?to={v.lat}%2C{v.lng}"
          >
            <Icon name="pin" size={18} />{i18n.t('game.directions')}
          </a>
          <a class="btn-secondary" href="/games/new?venue={v.id}">
            <Icon name="ball" size={18} />{i18n.t('venue.organizeHere')}
          </a>
        </div>
      </div>
    </section>

    <aside class="lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
      <section class="card flex flex-col gap-4 p-5" aria-labelledby="book-title">
        <h2 id="book-title" class="h2">{i18n.t('venue.book')}</h2>
        {#if !pitch}
          <p class="text-sm text-muted">{i18n.t('venue.noPitches')}</p>
        {:else}
          {#if v.pitches.filter((p) => p.active).length > 1}
            <nav class="flex flex-wrap gap-2" aria-label={i18n.t('venue.pitches')}>
              {#each v.pitches.filter((p) => p.active) as p (p.id)}
                <a
                  href={linkFor({ pitch: p.id })}
                  data-sveltekit-noscroll
                  data-sveltekit-replacestate
                  class="pill"
                  aria-current={p.id === data.pitchId ? 'true' : undefined}
                >
                  {p.name} · {p.format}
                </a>
              {/each}
            </nav>
          {/if}
          <div class="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {#each days as d (d)}
              <a
                href={linkFor({ date: d })}
                data-sveltekit-noscroll
                data-sveltekit-replacestate
                class="flex min-w-14 shrink-0 flex-col items-center rounded-xl border px-2.5 py-2 text-xs whitespace-nowrap {d ===
                data.date
                  ? 'border-pitch-600 bg-pitch-700 text-white'
                  : 'border-line bg-white'}"
                aria-current={d === data.date ? 'date' : undefined}
              >
                <span class="font-medium">{dayLabel(d)}</span>
                <span class="text-base font-bold">{Number(d.slice(8))}</span>
              </a>
            {/each}
          </div>

          {#if !data.availability || data.availability.slots.length === 0}
            <p class="rounded-xl bg-surface p-3 text-sm text-muted">
              {i18n.t('venue.closedThatDay')}
            </p>
          {:else}
            <div class="grid grid-cols-3 gap-2">
              {#each data.availability.slots as s (s.startsAt)}
                <button
                  type="button"
                  disabled={!s.available}
                  onclick={() => {
                    selected = s.startsAt;
                    slots = 1;
                  }}
                  class="tabular min-h-11 rounded-lg border px-2 py-2 text-sm font-medium transition {selected ===
                  s.startsAt
                    ? 'border-pitch-700 bg-pitch-700 text-white'
                    : s.available
                      ? 'border-line hover:border-pitch-600'
                      : 'border-line bg-surface text-muted line-through'}"
                  aria-pressed={selected === s.startsAt}
                >
                  {time(s.startsAt, i18n.locale)}
                </button>
              {/each}
            </div>
          {/if}

          <FormMessage {form} />
          {#if chosen}
            <form
              method="POST"
              action={actionUrl(page.url, 'book')}
              use:enhance
              class="flex flex-col gap-3 border-t border-line pt-4"
            >
              <input type="hidden" name="pitchId" value={pitch.id} />
              <input type="hidden" name="startsAt" value={chosen.startsAt} />
              <input type="hidden" name="durationMinutes" value={slots * pitch.slotMinutes} />
              {#if maxSlots > 1}
                <div>
                  <label class="label" for="slots">{i18n.t('game.duration')}</label>
                  <select class="input" id="slots" bind:value={slots}>
                    {#each Array.from({ length: maxSlots }, (_, i) => i + 1) as n (n)}
                      <option value={n}>
                        {i18n.t('common.minutes', { n: n * pitch.slotMinutes })}
                      </option>
                    {/each}
                  </select>
                </div>
              {/if}
              <fieldset class="grid grid-cols-2 gap-2">
                <legend class="label">{i18n.t('venue.payment')}</legend>
                <label
                  class="cursor-pointer rounded-xl border p-3 text-sm {method === 'cash'
                    ? 'border-pitch-600 bg-pitch-50'
                    : 'border-line'}"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash"
                    bind:group={method}
                    class="sr-only"
                  />
                  <Icon name="cash" size={18} /><span class="mt-1 block font-medium">
                    {i18n.t('payment.cash')}
                  </span>
                </label>
                <label
                  class="rounded-xl border p-3 text-sm {data.onlinePayments
                    ? 'cursor-pointer'
                    : 'opacity-50'} {method === 'online'
                    ? 'border-pitch-600 bg-pitch-50'
                    : 'border-line'}"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="online"
                    bind:group={method}
                    class="sr-only"
                    disabled={!data.onlinePayments}
                  />
                  <Icon name="card" size={18} /><span class="mt-1 block font-medium">
                    {i18n.t('payment.online')}
                  </span>
                </label>
              </fieldset>
              <div>
                <label class="label" for="notes">
                  {i18n.t('venue.notes')}
                  <span class="font-normal text-muted">({i18n.t('common.optional')})</span>
                </label>
                <input class="input" id="notes" name="notes" maxlength="500" />
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-muted">{i18n.t('booking.total')}</span>
                <span class="text-lg font-bold">
                  {money(chosen.priceCents * slots, i18n.locale)}
                </span>
              </div>
              {#if page.data.user}
                <button class="btn-primary w-full">
                  {method === 'online'
                    ? i18n.t('venue.bookAndPay')
                    : i18n.t('venue.confirmBooking')}
                </button>
              {:else}
                <a
                  href="/login?next={encodeURIComponent(page.url.pathname + page.url.search)}"
                  class="btn-primary w-full"
                >
                  {i18n.t('venue.signInToBook')}
                </a>
              {/if}
              <p class="text-xs text-muted">{i18n.t('booking.cancelPolicy')}</p>
            </form>
          {/if}
        {/if}
      </section>
    </aside>

    <div class="flex flex-col gap-6">
      <section class="card p-6">
        <h2 class="h2">{i18n.t('venue.pitches')}</h2>
        <ul class="mt-4 grid gap-3 sm:grid-cols-2">
          {#each v.pitches.filter((p) => p.active) as p (p.id)}
            <li class="rounded-xl border border-line p-4">
              <p class="font-semibold">{p.name}</p>
              <p class="mt-1 text-sm text-muted">
                {p.format} · {i18n.t(`surface.${p.surface}`)}{p.covered
                  ? ` · ${i18n.t('venue.covered')}`
                  : ''}{p.lit ? ` · ${i18n.t('venue.lit')}` : ''}
              </p>
              <p class="mt-2 text-sm font-semibold">
                {money(p.pricePerHourCents, i18n.locale)} / {i18n.t('common.hour')}
              </p>
            </li>
          {/each}
        </ul>
      </section>

      <section class="grid gap-6 md:grid-cols-2">
        <div class="card p-6">
          <h2 class="h2">{i18n.t('venue.hours')}</h2>
          <ul class="mt-3 divide-y divide-line text-sm">
            {#each [1, 2, 3, 4, 5, 6, 0] as wd (wd)}
              {@const h = v.hours.find((x) => x.weekday === wd)}
              <li class="flex justify-between py-2">
                <span>{weekdayName(wd, i18n.locale)}</span>
                <span class={h ? 'font-medium' : 'text-muted'}>
                  {h ? `${h.opensAt} – ${h.closesAt}` : i18n.t('venue.closed')}
                </span>
              </li>
            {/each}
          </ul>
        </div>
        <MapView
          styleUrl={page.data.mapStyle}
          markers={[{ lat: v.lat, lng: v.lng, title: v.name }]}
          zoom={15}
          class="min-h-64"
        />
      </section>
    </div>
  </div>
</div>
