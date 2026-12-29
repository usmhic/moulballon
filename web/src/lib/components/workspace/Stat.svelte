<script lang="ts">
  let {
    label,
    value,
    note = '',
  }: { label: string; value: string | number; note?: string } = $props();
</script>

<div class="card p-4">
  <dt class="text-sm text-muted">{label}</dt>
  <dd class="font-display tabular mt-1 text-xl font-extrabold sm:text-2xl">
    {value}
    {#if note}
      <span class="block font-sans text-xs font-medium tracking-normal text-muted">{note}</span>
    {/if}
  </dd>
</div>
