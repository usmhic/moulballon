import { useApp } from '@/state/app-state';
import { TabStack } from '@/ui/tab-stack';

export default function GroupsLayout() {
  const { t } = useApp();
  return <TabStack title={t('nav.groups')} />;
}
