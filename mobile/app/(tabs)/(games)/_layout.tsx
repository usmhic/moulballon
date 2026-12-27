import { useApp } from '@/app-state';
import { TabStack } from '@/tab-stack';

export default function GamesLayout() {
  const { t } = useApp();
  return <TabStack title={t('nav.games')} />;
}
