import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { api, ask } from '@/api';
import { fromGame, toChanges } from '@/domain/game-draft';
import { GameForm } from '@/parts/game-form';
import { useLoad } from '@/state/use-load';
import { LoadFailed, Loading } from '@/ui';

export default function EditGame() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(
    () => ask(api.GET('/v1/games/{id}', { params: { path: { id } } })),
    [id],
  );
  const { data, error, reload } = useLoad(load);
  if (!data) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  return (
    <GameForm
      editing
      start={fromGame(data)}
      submit={async (_input, draft) => {
        await ask(
          api.PATCH('/v1/games/{id}', { params: { path: { id } }, body: toChanges(draft) }),
        );
        router.back();
      }}
    />
  );
}
