<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { useI18n } from '#lib/i18n/index.js';
  import Icon from './Icon.svelte';

  const i18n = useI18n();
  let state = $state<'idle' | 'busy' | 'denied'>('idle');
  const active = $derived(page.url.searchParams.has('lat'));

  function locate() {
    if (active) {
      const u = new URL(page.url.href);
      u.searchParams.delete('lat');
      u.searchParams.delete('lng');
      goto(u.pathname + u.search, { reset: false });
      return;
    }
    if (!('geolocation' in navigator)) {
      state = 'denied';
      return;
    }
    state = 'busy';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state = 'idle';
        const u = new URL(page.url.href);
        u.searchParams.set('lat', pos.coords.latitude.toFixed(5));
        u.searchParams.set('lng', pos.coords.longitude.toFixed(5));
        u.searchParams.delete('offset');
        goto(u.pathname + u.search, { reset: false });
      },
      () => (state = 'denied'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }
</script>

<button
  type="button"
  class="{active ? 'btn-primary' : 'btn-secondary'} whitespace-nowrap"
  onclick={locate}
  disabled={state === 'busy'}
>
  <Icon name="locate" size={18} />
  {state === 'busy'
    ? i18n.t('common.locating')
    : active
      ? i18n.t('common.nearMeOn')
      : i18n.t('common.nearMe')}
</button>
{#if state === 'denied'}
  <p class="order-last col-span-full text-xs text-red-700" role="alert">
    {i18n.t('common.locationDenied')}
  </p>
{/if}
