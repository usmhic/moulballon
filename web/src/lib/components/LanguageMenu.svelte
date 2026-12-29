<script lang="ts">
  import { page } from '$app/state';
  import { localeNames, locales, useI18n } from '#lib/i18n/index.js';
  import Icon from './Icon.svelte';

  /** `up` opens the list above the button, for menus at the bottom of the screen. */
  let { up = false, dark = false }: { up?: boolean; dark?: boolean } = $props();
  const i18n = useI18n();
</script>

<details class="relative">
  <summary
    class="cursor-pointer list-none px-2.5 {dark
      ? 'btn text-white/80 hover:bg-white/10 hover:text-white'
      : 'btn-ghost'}"
    aria-label={i18n.t('nav.language')}
  >
    <Icon name="globe" size={20} />
    <span class="hidden text-xs uppercase lg:inline">{i18n.locale}</span>
  </summary>
  <form
    method="POST"
    action="/language"
    class="card absolute z-40 flex w-40 flex-col p-1 text-ink {up
      ? 'start-0 bottom-full mb-2'
      : 'end-0 mt-2'}"
  >
    <input type="hidden" name="next" value={page.url.pathname + page.url.search} />
    {#each locales as l (l)}
      <button
        name="locale"
        value={l}
        class="rounded-lg px-3 py-2 text-start text-sm hover:bg-pitch-50 {l === i18n.locale
          ? 'font-semibold text-pitch-800'
          : ''}"
        lang={l}
      >
        {localeNames[l]}
      </button>
    {/each}
  </form>
</details>
