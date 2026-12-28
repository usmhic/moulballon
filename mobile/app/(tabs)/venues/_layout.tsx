import { useApp } from '@/state/app-state';
import { TabStack } from '@/ui/tab-stack';

export default function VenuesLayout() {
  const { t } = useApp();
  return <TabStack title={t('nav.venues')} />;
}
