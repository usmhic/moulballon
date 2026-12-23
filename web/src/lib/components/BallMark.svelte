<script lang="ts">
  // The ball from the logo (brand/mark.svg), filling its box. The four taken panels use the text
  // colour; the free one is always orange.
  let { class: className = '' }: { class?: string } = $props();
</script>

<svg
  viewBox="0 0 64 64"
  class={className}
  aria-hidden="true"
  stroke-width="2.4"
  stroke-linejoin="round"
>
  <path
    class="fill-current stroke-current"
    d="M62.07 25.33A30.8 30.8 0 0 1 52.41 55.07Q44.71 46.75 42.96 35.56Q50.96 27.54 62.07 25.33ZM47.63 58.54A30.8 30.8 0 0 1 16.37 58.54Q21.9 48.65 32 43.52Q42.1 48.65 47.63 58.54ZM11.59 55.07A30.8 30.8 0 0 1 1.93 25.33Q13.04 27.54 21.04 35.56Q19.29 46.75 11.59 55.07ZM3.75 19.72A30.8 30.8 0 0 1 29.05 1.34Q30.39 12.59 25.23 22.68Q14.04 24.47 3.75 19.72Z"
  />
  <path
    class="fill-bib-400 stroke-bib-400"
    d="M34.95 1.34A30.8 30.8 0 0 1 60.25 19.72Q49.96 24.47 38.77 22.68Q33.61 12.59 34.95 1.34Z"
  />
</svg>
