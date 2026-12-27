import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ApiFailure, api, ask } from '@/api';
import { useApp } from '@/app-state';
import { InviteList } from '@/invite-list';
import { LoadFailed, Loading } from '@/ui';
import { useLoad } from '@/use-load';

export default function InviteToGroup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useApp();
  const load = useCallback(async () => {
    const path = { params: { path: { id } } };
    const [members, invitations, connections] = await Promise.all([
      ask(api.GET('/v1/groups/{id}/members', path)),
      ask(api.GET('/v1/groups/{id}/invitations', path)),
      ask(api.GET('/v1/connections')),
    ]);
    const known = new Set([
      ...members.map((m) => m.userId),
      ...invitations.filter((i) => i.status === 'pending').map((i) => i.inviteeId),
    ]);
    return connections
      .filter((c) => c.status === 'accepted' && !known.has(c.player.id))
      .map((c) => c.player);
  }, [id]);
  const { data, error, reload } = useLoad(load);
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  return (
    <InviteList
      players={data}
      empty={t('groups.inviteNone')}
      submit={async (ids) => {
        for (const userId of ids) {
          try {
            await ask(
              api.POST('/v1/groups/{id}/invitations', {
                params: { path: { id } },
                body: { userId },
              }),
            );
          } catch (e) {
            // Sent by an earlier try that stopped halfway.
            if (!(e instanceof ApiFailure && e.code === 'already_invited')) throw e;
          }
        }
        router.back();
      }}
    />
  );
}
