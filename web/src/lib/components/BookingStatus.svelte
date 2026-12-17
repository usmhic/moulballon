<script lang="ts">
  import type { Booking } from '#lib/api/types.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { status }: { status: Booking['status'] } = $props();
  const i18n = useI18n();
  const tone: Record<Booking['status'], string> = {
    pending_payment: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-pitch-100 text-pitch-800',
    completed: 'bg-slate-100 text-slate-700',
    cancelled: 'bg-red-50 text-red-700',
    expired: 'bg-slate-100 text-slate-500',
    no_show: 'bg-red-50 text-red-700',
  };
</script>

<span class="chip {tone[status]}">{i18n.t(`bookingStatus.${status}`)}</span>
