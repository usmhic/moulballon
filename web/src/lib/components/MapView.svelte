<script lang="ts" module>
  export interface MapMarker {
    lat: number;
    lng: number;
    title: string;
    href?: string;
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import type { Map as MlMap, Marker } from 'maplibre-gl';
  import { COUNTRY_VIEW } from '#lib/cities.js';
  import { useI18n } from '#lib/i18n/index.js';

  let {
    styleUrl,
    markers = [],
    center = null,
    zoom = 12,
    pick = $bindable(null),
    class: className = 'h-80',
  }: {
    styleUrl: string;
    markers?: MapMarker[];
    center?: [number, number] | null;
    zoom?: number;
    pick?: { lat: number; lng: number } | null;
    class?: string;
  } = $props();

  const i18n = useI18n();
  let container: HTMLDivElement;
  let map = $state<MlMap | null>(null);
  let lib: typeof import('maplibre-gl') | null = null;
  let placed: Marker[] = [];
  let pickMarker: Marker | null = null;
  let failed = $state(false);
  const picking = pick !== null;

  onMount(() => {
    let disposed = false;
    (async () => {
      try {
        const [ml, worker] = await Promise.all([
          import('maplibre-gl'),
          // MapLibre looks for its worker next to its own module, which is not
          // where the bundler puts it, so hand it the emitted asset URL.
          import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
          import('maplibre-gl/dist/maplibre-gl.css'),
        ]);
        if (disposed) return;
        ml.setWorkerUrl(worker.default);
        lib = ml;
        const m = new ml.Map({
          container,
          style: styleUrl,
          // With nothing to show, the map opens on the whole country.
          center: pick
            ? [pick.lng, pick.lat]
            : (center ??
              (markers[0]
                ? [markers[0].lng, markers[0].lat]
                : [COUNTRY_VIEW.lng, COUNTRY_VIEW.lat])),
          zoom: pick || center || markers.length ? zoom : COUNTRY_VIEW.zoom,
          attributionControl: { compact: true },
        });
        // A style or tile server that cannot be reached leaves an empty canvas;
        // show the fallback message instead.
        m.on('error', () => {
          if (!m.isStyleLoaded()) failed = true;
        });
        m.on('load', () => (failed = false));
        m.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
        if (picking) {
          m.on('click', (e) => {
            pick = { lat: Number(e.lngLat.lat.toFixed(6)), lng: Number(e.lngLat.lng.toFixed(6)) };
          });
        }
        map = m;
      } catch {
        failed = true;
      }
    })();
    return () => {
      disposed = true;
      map?.remove();
    };
  });

  // Keep markers in sync with the data.
  $effect(() => {
    const m = map;
    if (!m || !lib) return;
    for (const mk of placed) mk.remove();
    placed = markers.map((p) => {
      const el = document.createElement(p.href ? 'a' : 'div');
      el.className =
        'flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-pitch-700 text-white shadow-lg';
      el.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/></svg>';
      el.title = p.title;
      if (p.href) (el as HTMLAnchorElement).href = p.href;
      return new lib!.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(m);
    });
    if (!picking && markers.length > 1) {
      const b = new lib.LngLatBounds();
      for (const p of markers) b.extend([p.lng, p.lat]);
      m.fitBounds(b, { padding: 48, maxZoom: 14, duration: 0 });
    }
  });

  $effect(() => {
    const m = map;
    if (!m || !lib || !pick) return;
    if (!pickMarker)
      pickMarker = new lib.Marker({ color: '#0f7648' }).setLngLat([pick.lng, pick.lat]).addTo(m);
    else pickMarker.setLngLat([pick.lng, pick.lat]);
  });
</script>

<div class="relative overflow-hidden rounded-card bg-pitch-50 {className}">
  <div
    bind:this={container}
    class="absolute inset-0"
    role="region"
    aria-label={i18n.t('common.map')}
  ></div>
  {#if failed}
    <p class="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted">
      {i18n.t('common.mapUnavailable')}
    </p>
  {/if}
  {#if picking}
    <p
      class="pointer-events-none absolute start-2 bottom-2 rounded-lg bg-white/90 px-2 py-1 text-xs font-medium"
    >
      {i18n.t('common.tapToPlace')}
    </p>
  {/if}
</div>
