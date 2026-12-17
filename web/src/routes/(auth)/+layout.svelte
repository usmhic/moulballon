<script lang="ts">
  import type { LayoutProps } from './$types';
  let { children }: LayoutProps = $props();
</script>

<div class="page flex justify-center">
  <div class="w-full max-w-md py-6">{@render children()}</div>
</div>
