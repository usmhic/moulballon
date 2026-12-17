<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import VenueFields from '#lib/components/VenueFields.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
</script>

<svelte:head><title>{i18n.t('owner.addVenue')} · {i18n.t('app.name')}</title></svelte:head>

<div class="page max-w-2xl">
  <a href="/owner" class="btn-ghost -ms-3 mb-2 px-3">
    <Icon name="back" size={18} class="flip-rtl" />{i18n.t('owner.title')}
  </a>
  <h1 class="h1">{i18n.t('owner.addVenue')}</h1>
  <ol class="mt-3 flex flex-wrap gap-2 text-xs font-medium text-muted">
    <li class="chip">1 · {i18n.t('owner.steps.details')}</li>
    <li class="chip bg-surface text-muted">2 · {i18n.t('owner.steps.pitches')}</li>
    <li class="chip bg-surface text-muted">3 · {i18n.t('owner.steps.hours')}</li>
    <li class="chip bg-surface text-muted">4 · {i18n.t('owner.steps.publish')}</li>
  </ol>
  <form method="POST" use:enhance class="card mt-6 flex flex-col gap-4 p-6">
    <FormMessage {form} />
    <VenueFields
      cities={data.cities}
      amenities={data.amenities}
      values={(form?.values ?? {}) as Record<string, unknown>}
      {form}
    />
    <button class="btn-primary self-start">{i18n.t('owner.venue.createContinue')}</button>
  </form>
</div>
