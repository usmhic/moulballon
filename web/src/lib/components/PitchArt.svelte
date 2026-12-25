<!-- A pitch seen from above, shown where a venue has no photo yet. Decorative. -->
<script lang="ts">
  let { class: className = '' }: { class?: string } = $props();
</script>

<svg
  viewBox="0 0 320 180"
  preserveAspectRatio="xMidYMid slice"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  aria-hidden="true"
  class="h-full w-full {className}"
>
  <g fill="currentColor" stroke="none" opacity="0.18">
    {#each [0, 80, 160, 240] as x (x)}<rect {x} width="40" height="180" />{/each}
  </g>
  <path d="M20 18h280v144H20zM160 18v144M20 54h38v72H20M300 54h-38v72h38" />
  <circle cx="160" cy="90" r="28" />
  <circle cx="160" cy="90" r="2.5" fill="currentColor" stroke="none" />
</svg>
