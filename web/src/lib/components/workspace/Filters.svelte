<!-- What a list is filtered by lives in the address, so a link or the back button finds it again. -->
<script lang="ts" module>
  export interface Choice {
    name: string;
    label: string;
    options: { value: string; label: string }[];
  }
</script>

<script lang="ts">
  import { page } from '$app/state';
  import { useI18n } from '#lib/i18n/index.js';
  import Icon from '../Icon.svelte';

  let { search = '', choices = [] }: { search?: string; choices?: Choice[] } = $props();
  const i18n = useI18n();
  const q = $derived(page.url.searchParams);
  let timer: ReturnType<typeof setTimeout>;
</script>

<form
  method="GET"
  class="mt-5 flex flex-wrap gap-2"
  data-sveltekit-keepfocus
  data-sveltekit-replacestate
  onsubmit={() => clearTimeout(timer)}
>
  {#if search}
    <label class="relative min-w-0 grow basis-64">
      <span class="sr-only">{search}</span>
      <Icon
        name="search"
        size={18}
        class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        name="q"
        class="input ps-10"
        placeholder={search}
        value={q.get('q') ?? ''}
        oninput={(e) => {
          const { form } = e.currentTarget;
          clearTimeout(timer);
          // Wait until the typing pauses.
          timer = setTimeout(() => form?.requestSubmit(), 350);
        }}
      />
    </label>
  {/if}
  {#each choices as choice (choice.name)}
    <select
      name={choice.name}
      class="input w-auto grow sm:grow-0"
      aria-label={choice.label}
      onchange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      <option value="">{choice.label}: {i18n.t('common.all').toLowerCase()}</option>
      {#each choice.options as o (o.value)}
        <option value={o.value} selected={q.get(choice.name) === o.value}>{o.label}</option>
      {/each}
    </select>
  {/each}
  <noscript><button class="btn-secondary">{i18n.t('common.search')}</button></noscript>
</form>
