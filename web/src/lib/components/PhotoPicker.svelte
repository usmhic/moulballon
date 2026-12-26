<script lang="ts">
  import { useI18n } from '#lib/i18n/index.js';
  import Icon from './Icon.svelte';

  // One button: choosing the photo sends it. Without JavaScript a second button sends it.
  let {
    label,
    busy = false,
    onpick,
  }: { label: string; busy?: boolean; onpick?: (file: File) => void } = $props();
  const i18n = useI18n();
</script>

<label
  class="btn-secondary relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pitch-600"
  aria-busy={busy}
>
  <Icon name="image" size={18} />{busy ? i18n.t('common.sending') : label}
  <input
    type="file"
    name="file"
    accept="image/jpeg,image/png,image/webp"
    required
    class="sr-only"
    onchange={(e) => {
      const input = e.currentTarget;
      const file = input.files?.[0];
      if (!file) return;
      onpick?.(file);
      input.form?.requestSubmit();
      // So the same photo can be chosen again if sending it failed.
      input.value = '';
    }}
  />
</label>
<noscript><button class="btn-primary">{i18n.t('settings.upload')}</button></noscript>
