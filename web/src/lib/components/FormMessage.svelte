<script lang="ts">
  import { errorMessage, useI18n } from '#lib/i18n/index.js';

  let {
    form,
    success = '',
  }: { form?: { code?: string; message?: string; ok?: boolean } | null; success?: string } =
    $props();
  const i18n = useI18n();
</script>

{#if form?.ok && success}
  <p role="status" class="rounded-xl bg-pitch-50 px-4 py-3 text-sm font-medium text-pitch-800">
    {success}
  </p>
{:else if form?.code || form?.message}
  {#if form.code !== 'validation_failed'}
    <p role="alert" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
      {errorMessage(i18n.t, form.code, form.message)}
    </p>
  {:else}
    <p role="alert" class="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
      {i18n.t('errors.validation_failed')}
    </p>
  {/if}
{/if}
