<script lang="ts">
  import type { Venue } from '#lib/api/types.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { status }: { status: Venue['status'] } = $props();
  const i18n = useI18n();
  const tone: Record<Venue['status'], string> = {
    draft: 'bg-slate-100 text-slate-700',
    published: 'bg-pitch-100 text-pitch-800',
    suspended: 'bg-red-50 text-red-700',
  };
</script>

<span class="chip {tone[status]}">{i18n.t(`venueStatus.${status}`)}</span>
