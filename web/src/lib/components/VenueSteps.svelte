<!-- The way from an empty venue to one that players can book, with what is done and what is next. -->
<script lang="ts">
  import type { VenueDetail } from '#lib/api/types.js';
  import { useI18n } from '#lib/i18n/index.js';
  import { nextVenueStep, venueProgress, venueSteps, type VenueStep } from '#lib/venue-steps.js';
  import Icon from './Icon.svelte';

  /** `compact` leaves the explanations out on phones, for pages where a form follows. */
  let { venue, compact = false }: { venue: VenueDetail | null; compact?: boolean } = $props();
  const i18n = useI18n();
  const done = $derived(venueProgress(venue));
  const next = $derived(nextVenueStep(venue));
  const href = (step: VenueStep) =>
    !venue
      ? '/owner/venues/new'
      : `/owner/venues/${venue.id}${step === 'publish' ? '' : `?tab=${step}`}`;
</script>

<ol class="grid gap-1 sm:grid-cols-5 sm:gap-3 {compact ? 'grid-cols-5' : ''}">
  {#each venueSteps as step, i (step)}
    {@const reachable = venue !== null || step === 'details'}
    <li>
      <svelte:element
        this={reachable ? 'a' : 'div'}
        href={reachable ? href(step) : undefined}
        aria-current={step === next ? 'step' : undefined}
        class="flex h-full items-center rounded-xl border sm:flex-col sm:items-start sm:gap-2 sm:p-3 sm:text-sm {compact
          ? 'flex-col gap-1 px-0.5 py-2 text-[11px]'
          : 'gap-3 p-3 text-sm'} {step === next
          ? 'border-pitch-600 bg-pitch-50'
          : 'border-transparent'} {reachable ? 'hover:bg-pitch-50' : 'text-muted'}"
      >
        <span
          class="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold {done[step]
            ? 'bg-pitch-700 text-white'
            : step === next
              ? 'bg-bib-400 text-pitch-950'
              : 'bg-line/60 text-muted'}"
        >
          {#if done[step]}<Icon name="check" size={16} label={i18n.t('owner.steps.done')} />{:else}
            {i + 1}{/if}
        </span>
        <span>
          <span class="block font-semibold">{i18n.t(`owner.steps.${step}`)}</span>
          <span class="block text-xs text-muted {compact ? 'max-sm:hidden' : ''}">
            {i18n.t(`owner.steps.${step}.text`)}
          </span>
        </span>
      </svelte:element>
    </li>
  {/each}
</ol>
