import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Alert, View } from 'react-native';
import { api, ask } from '@/api';
import { GroupForm } from '@/parts/group-form';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useLoad } from '@/state/use-load';
import { Button, LoadFailed, Loading, Problem } from '@/ui';

export default function EditGroup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useApp();
  const path = { params: { path: { id } } };
  const load = useCallback(
    () => ask(api.GET('/v1/groups/{id}', { params: { path: { id } } })),
    [id],
  );
  const { data: group, error, reload } = useLoad(load);
  const removal = useAction();
  if (!group) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const remove = () =>
    Alert.alert(t('groups.delete'), t('groups.deleteHint'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('groups.deleteConfirm'),
        style: 'destructive',
        onPress: () =>
          void removal.run(async () => {
            await ask(api.DELETE('/v1/groups/{id}', path));
            router.dismissTo('/groups');
          }),
      },
    ]);

  return (
    <GroupForm
      start={{
        name: group.name,
        description: group.description,
        cityId: group.cityId ?? undefined,
      }}
      action={t('common.save')}
      submit={async (body) => {
        await ask(api.PATCH('/v1/groups/{id}', { ...path, body }));
        router.back();
      }}
    >
      {group.myRole === 'owner' ? (
        <View style={{ gap: 12, marginTop: 24 }}>
          <Problem error={removal.error} />
          <Button
            variant="danger"
            title={t('groups.delete')}
            busy={removal.busy}
            onPress={remove}
          />
        </View>
      ) : null}
    </GroupForm>
  );
}
