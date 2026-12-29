<script lang="ts">
  import type { LayoutProps } from './$types';
  import SiteFrame from '#lib/components/SiteFrame.svelte';

  let { children }: LayoutProps = $props();
</script>

<SiteFrame>{@render children()}</SiteFrame>
