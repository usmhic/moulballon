<!-- A button for something that counts at once: it says what will happen and asks before sending the
     form. With `reason`, the words typed go to the person concerned. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import { actionUrl } from '#lib/actions.js';
  import { errorMessage, useI18n } from '#lib/i18n/index.js';
  import Icon, { type IconName } from '../Icon.svelte';

  let {
    action,
    values,
    label,
    title,
    text = '',
    reason = false,
    danger = false,
    icon,
  }: {
    /** The named form action of the page. */
    action: string;
    values: Record<string, string>;
    label: string;
    title: string;
    text?: string;
    reason?: boolean;
    danger?: boolean;
    icon?: IconName;
  } = $props();
  const i18n = useI18n();
  const id = $props.id();
  let open = $state(false);
  let sending = $state(false);
  let error = $state('');
  let dialog = $state<HTMLDialogElement>();

  async function ask() {
    open = true;
    error = '';
    await tick();
    dialog?.showModal();
  }
</script>

<button type="button" class="btn-ghost px-3 {danger ? 'text-red-700' : ''}" onclick={ask}>
  {#if icon}<Icon name={icon} size={16} />{/if}{label}
</button>

{#if open}
  <dialog
    bind:this={dialog}
    aria-labelledby="{id}-title"
    onclose={() => (open = false)}
    class="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-card bg-white p-6 text-start text-ink shadow-raised backdrop:bg-pitch-950/50"
  >
    <form
      method="POST"
      action={actionUrl(page.url, action)}
      class="flex flex-col gap-4"
      use:enhance={() => {
        sending = true;
        return async ({ result, update }) => {
          sending = false;
          if (result.type === 'failure') {
            const e = result.data as { code?: string; message?: string } | undefined;
            error = errorMessage(i18n.t, e?.code, e?.message);
            return;
          }
          dialog?.close();
          await update();
        };
      }}
    >
      <h2 id="{id}-title" class="h2">{title}</h2>
      {#if text}<p class="text-sm text-muted">{text}</p>{/if}
      {#each Object.entries(values) as [name, value] (name)}
        <input type="hidden" {name} {value} />
      {/each}
      {#if reason}
        <div>
          <label class="label" for="{id}-reason">
            {i18n.t('workspace.reason')}
            <span class="font-normal text-muted">({i18n.t('common.optional')})</span>
          </label>
          <input class="input" id="{id}-reason" name="reason" maxlength="200" />
        </div>
      {/if}
      {#if error}<p role="alert" class="text-sm font-medium text-red-700">{error}</p>{/if}
      <div class="flex flex-wrap justify-end gap-2">
        <button type="button" class="btn-secondary" onclick={() => dialog?.close()}>
          {i18n.t('common.back')}
        </button>
        <button class={danger ? 'btn-danger' : 'btn-primary'} disabled={sending}>{label}</button>
      </div>
    </form>
  </dialog>
{/if}
