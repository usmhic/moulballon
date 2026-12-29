import { useApp } from '@/state/app-state';
import { TabStack } from '@/ui/tab-stack';

export default function Layout() {
  return <TabStack title={useApp().t('workspace.overview')} />;
}
