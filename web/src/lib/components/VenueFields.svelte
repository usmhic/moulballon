<script lang="ts">
  import { untrack } from 'svelte';
  import { page } from '$app/state';
  import type { City, Venue } from '#lib/api/types.js';
  import { cityCentre, DEFAULT_CITY_ID } from '#lib/cities.js';
  import { cityName } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';
  import FieldError from './FieldError.svelte';
  import MapView from './MapView.svelte';

  let {
    venue = null,
    values = {},
    cities,
    amenities,
    form,
  }: {
    venue?: Venue | null;
    values?: Record<string, unknown>;
    cities: City[];
    amenities: string[];
    form?: { fields?: Record<string, string> } | null;
  } = $props();
  const i18n = useI18n();
  const val = <T,>(k: string, fallback: T): T => (k in values ? (values[k] as T) : fallback);
  // The marker starts where the venue is (or in the owner's city) and follows the owner's clicks.
  let pick = $state<{ lat: number; lng: number }>(
    untrack(() => cityCentre(cities, venue?.cityId ?? page.data.user?.cityId)),
  );
  $effect.pre(() => {
    const lat = val<number | undefined>('lat', venue?.lat);
    const lng = val<number | undefined>('lng', venue?.lng);
    if (lat != null && lng != null) pick = { lat, lng };
  });
  const chosen = $derived(val<string[]>('amenities', venue?.amenities ?? []));
</script>

<div>
  <label class="label" for="name">{i18n.t('owner.venue.name')}</label>
  <input
    class="input"
    id="name"
    name="name"
    required
    minlength="3"
    maxlength="100"
    value={val('name', venue?.name ?? '')}
  />
  <FieldError {form} name="name" />
</div>
<div>
  <label class="label" for="description">{i18n.t('owner.venue.description')}</label>
  <textarea
    class="input min-h-28"
    id="description"
    name="description"
    maxlength="2000"
    placeholder={i18n.t('owner.venue.descriptionPlaceholder')}
    >{val('description', venue?.description ?? '')}</textarea
  >
  <FieldError {form} name="description" />
</div>
<div class="grid gap-4 sm:grid-cols-2">
  <div>
    <label class="label" for="cityId">{i18n.t('auth.city')}</label>
    <select class="input" id="cityId" name="cityId">
      {#each cities as c (c.id)}<option
          value={c.id}
          selected={c.id ===
            val('cityId', venue?.cityId ?? page.data.user?.cityId ?? DEFAULT_CITY_ID)}
        >
          {cityName(c, i18n.locale)}
        </option>{/each}
    </select>
    <FieldError {form} name="cityId" />
  </div>
  <div>
    <label class="label" for="phone">{i18n.t('common.phone')}</label>
    <input
      class="input"
      id="phone"
      name="phone"
      type="tel"
      inputmode="tel"
      placeholder="+212 5…"
      value={val('phone', venue?.phone ?? '')}
    />
    <FieldError {form} name="phone" />
  </div>
</div>
<div>
  <label class="label" for="address">{i18n.t('owner.venue.address')}</label>
  <input
    class="input"
    id="address"
    name="address"
    required
    maxlength="200"
    value={val('address', venue?.address ?? '')}
  />
  <FieldError {form} name="address" />
</div>
<div>
  <p class="label">{i18n.t('owner.venue.location')}</p>
  <p class="mb-2 text-xs text-muted">{i18n.t('owner.venue.locationHint')}</p>
  <input type="hidden" name="lat" value={pick.lat} />
  <input type="hidden" name="lng" value={pick.lng} />
  <MapView styleUrl={page.data.mapStyle} bind:pick zoom={15} class="h-72" />
  <FieldError {form} name="lat" />
</div>
<fieldset>
  <legend class="label">{i18n.t('owner.venue.amenities')}</legend>
  <div class="flex flex-wrap gap-2">
    {#each amenities as a (a)}
      <label
        class="chip cursor-pointer bg-surface text-ink has-checked:bg-pitch-700 has-checked:text-white"
      >
        <input
          type="checkbox"
          class="sr-only"
          name="amenities"
          value={a}
          checked={chosen.includes(a)}
        />{i18n.t(`amenity.${a}`)}
      </label>
    {/each}
  </div>
</fieldset>
