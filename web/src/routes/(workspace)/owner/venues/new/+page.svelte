<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  import FormMessage from '#lib/components/FormMessage.svelte';
  import VenueFields from '#lib/components/VenueFields.svelte';
  import VenueSteps from '#lib/components/VenueSteps.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import { useI18n } from '#lib/i18n/index.js';

  let { data, form }: PageProps = $props();
  const i18n = useI18n();
</script>

<PageHead title={i18n.t('owner.addVenue')} />
<div class="mt-4"><VenueSteps venue={null} compact /></div>
<form method="POST" use:enhance class="card mt-6 flex max-w-2xl flex-col gap-4 p-4 sm:p-6">
  <FormMessage {form} />
  <VenueFields
    cities={data.cities}
    amenities={data.amenities}
    values={(form?.values ?? {}) as Record<string, unknown>}
    {form}
  />
  <button class="btn-primary self-start">{i18n.t('owner.venue.createContinue')}</button>
</form>
