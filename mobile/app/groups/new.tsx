import { router } from 'expo-router';
import { api, ask } from '@/api';
import { GroupForm } from '@/parts/group-form';
import { useApp } from '@/state/app-state';

export default function NewGroup() {
  const { t } = useApp();
  return (
    <GroupForm
      action={t('groups.create')}
      submit={async (body) => {
        const group = await ask(api.POST('/v1/groups', { body }));
        router.replace(`/groups/${group.id}`);
      }}
    />
  );
}
