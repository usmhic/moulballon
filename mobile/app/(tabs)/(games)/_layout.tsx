import { useApp } from '@/state/app-state';
import { TabStack } from '@/ui/tab-stack';

export default function GamesLayout() {
  const { t } = useApp();
  return <TabStack title={t('nav.games')} />;
}
