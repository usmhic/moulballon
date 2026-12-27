import { useApp } from '@/app-state';
import { TabStack } from '@/tab-stack';

export default function MeLayout() {
  const { t } = useApp();
  return <TabStack title={t('nav.me')} />;
}
