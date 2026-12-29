<script lang="ts">
  import type { PageProps } from './$types';
  import type { AdminUser } from '#lib/api/types.js';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import ConfirmButton from '#lib/components/workspace/ConfirmButton.svelte';
  import Filters from '#lib/components/workspace/Filters.svelte';
  import PageHead from '#lib/components/workspace/PageHead.svelte';
  import Pager from '#lib/components/workspace/Pager.svelte';
  import { shortDate } from '#lib/format.js';
  import { useI18n } from '#lib/i18n/index.js';

  let { data }: PageProps = $props();
  const i18n = useI18n();
  const facts = (u: AdminUser) =>
    [
      u.venues ? i18n.t('owner.stat.venues', { n: u.venues }) : '',
      i18n.t('admin.bookingCount', { n: u.bookings }),
      i18n.t('admin.gameCount', { n: u.games }),
      i18n.t('admin.since', { date: shortDate(u.createdAt, i18n.locale) }),
      u.lastActiveAt
        ? i18n.t('admin.lastSeen', { date: shortDate(u.lastActiveAt, i18n.locale) })
        : '',
    ]
      .filter(Boolean)
      .join(' · ');
</script>

<PageHead title={i18n.t('admin.people')} text={i18n.t('admin.peopleHint')} />
<Filters
  search={i18n.t('admin.searchPeople')}
  choices={[
    {
      name: 'role',
      label: i18n.t('admin.role'),
      options: data.roles.map((r) => ({ value: r, label: i18n.t(`role.${r}`) })),
    },
    {
      name: 'suspended',
      label: i18n.t('owner.status'),
      options: [{ value: '1', label: i18n.t('admin.suspended') }],
    },
  ]}
/>

{#if data.list.items.length === 0}
  <div class="mt-4"><EmptyState icon="users" title={i18n.t('workspace.noMatch')} /></div>
{:else}
  <ul class="card mt-4 divide-y divide-line">
    {#each data.list.items as u (u.id)}
      {@const me = u.id === data.user?.id}
      <li class="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
        <div class="min-w-0 basis-80 grow">
          <p class="flex flex-wrap items-center gap-2">
            <a href="/players/{u.id}" class="font-semibold hover:underline">{u.displayName}</a>
            {#if me}<span class="text-sm text-muted">({i18n.t('common.you')})</span>{/if}
            {#if u.role !== 'player'}<span class="chip">{i18n.t(`role.${u.role}`)}</span>{/if}
            {#if u.suspendedAt}
              <span class="chip bg-red-50 text-red-700">{i18n.t('admin.suspended')}</span>
            {/if}
          </p>
          <p class="text-sm break-all text-muted"><bdi>{u.email}</bdi></p>
          <p class="mt-0.5 text-xs text-muted">{facts(u)}</p>
          {#if u.suspendedReason}
            <p class="mt-1 text-sm text-red-700">
              {i18n.t('workspace.reason')} : <bdi>{u.suspendedReason}</bdi>
            </p>
          {/if}
        </div>
        {#if !me}
          <div class="-mx-3 flex flex-wrap sm:mx-0">
            {#if u.suspendedAt}
              <ConfirmButton
                action="restore"
                values={{ id: u.id }}
                label={i18n.t('admin.restore')}
                title={i18n.t('admin.restoreUser', { name: u.displayName })}
                text={i18n.t('admin.restoreUserText')}
              />
            {:else}
              {#if u.role === 'admin'}
                <ConfirmButton
                  action="role"
                  values={{ id: u.id, role: u.venues ? 'owner' : 'player' }}
                  label={i18n.t('admin.removeAdmin')}
                  title={i18n.t('admin.removeAdminTitle', { name: u.displayName })}
                  text={i18n.t('admin.removeAdminText')}
                />
              {:else}
                <ConfirmButton
                  action="role"
                  values={{ id: u.id, role: 'admin' }}
                  label={i18n.t('admin.makeAdmin')}
                  title={i18n.t('admin.makeAdminTitle', { name: u.displayName })}
                  text={i18n.t('admin.makeAdminText')}
                />
              {/if}
              <ConfirmButton
                action="suspend"
                values={{ id: u.id }}
                label={i18n.t('admin.suspend')}
                title={i18n.t('admin.suspendUser', { name: u.displayName })}
                text={i18n.t('admin.suspendUserText')}
                reason
                danger
              />
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>
  <Pager {...data.query} nextOffset={data.list.nextOffset} />
{/if}
