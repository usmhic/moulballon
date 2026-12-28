import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { api, ask } from '@/api';
import { type Invitee, InviteList } from '@/parts/invite-list';
import { useApp } from '@/state/app-state';
import { useLoad } from '@/state/use-load';
import { LoadFailed, Loading } from '@/ui';

export default function InviteToGame() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { app } = useApp();
  const load = useCallback(async () => {
    const [game, connections] = await Promise.all([
      ask(api.GET('/v1/games/{id}', { params: { path: { id } } })),
      ask(api.GET('/v1/connections')),
    ]);
    // A group's game can bring in its members too, known or not.
    const members = game.groupId
      ? await ask(
          api.GET('/v1/groups/{id}/members', { params: { path: { id: game.groupId } } }),
        ).catch(() => [])
      : [];
    const there = new Set(game.participants.map((p) => p.userId));
    const people = new Map<string, Invitee>();
    for (const c of connections) if (c.status === 'accepted') people.set(c.player.id, c.player);
    for (const m of members) people.set(m.userId, { ...m, id: m.userId });
    return [...people.values()].filter((p) => !there.has(p.id));
  }, [id]);
  const { data, error, reload } = useLoad(load);
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  return (
    <InviteList
      players={data}
      empty={app.inviteNobody}
      submit={async (userIds) => {
        await ask(
          api.POST('/v1/games/{id}/invitations', {
            params: { path: { id } },
            body: { userIds },
          }),
        );
        router.back();
      }}
    />
  );
}
