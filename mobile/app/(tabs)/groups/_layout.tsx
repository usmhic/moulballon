import { useApp } from '@/app-state';
import { TabStack } from '@/tab-stack';

export default function GroupsLayout() {
  const { t } = useApp();
  return <TabStack title={t('nav.groups')} />;
}
