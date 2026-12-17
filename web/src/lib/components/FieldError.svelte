<script lang="ts">
  import { useI18n } from '#lib/i18n/index.js';

  let {
    form,
    name,
    id = '',
  }: { form?: { fields?: Record<string, string> } | null; name: string; id?: string } = $props();
  const i18n = useI18n();
  const code = $derived(form?.fields?.[name]);
</script>

{#if code}
  <p {id} class="mt-1 text-xs font-medium text-red-600">{i18n.t(`field.${code}`)}</p>
{/if}
