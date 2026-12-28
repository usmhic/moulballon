import { useApp } from '@/state/app-state';
import { TabStack } from '@/ui/tab-stack';

export default function MeLayout() {
  const { t } = useApp();
  return <TabStack title={t('nav.me')} />;
}
