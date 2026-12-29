import { NativeTabs } from 'expo-router/native-tabs';
import { useApp } from '@/state/app-state';
import { useTabBar } from '@/ui';

/** The app of someone who plays. */
export default function TabsLayout() {
  const { t, unread } = useApp();
  const tabBar = useTabBar();
  return (
    <NativeTabs {...tabBar}>
      <NativeTabs.Trigger name="(games)">
        <NativeTabs.Trigger.Label>{t('nav.games')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'soccerball', selected: 'soccerball' }}
          md="sports_soccer"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="venues">
        <NativeTabs.Trigger.Label>{t('nav.venues')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'sportscourt', selected: 'sportscourt.fill' }}
          md="stadium"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="groups">
        <NativeTabs.Trigger.Label>{t('nav.groups')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.3', selected: 'person.3.fill' }}
          md="groups"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="me">
        <NativeTabs.Trigger.Label>{t('nav.me')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
          md="account_circle"
        />
        {unread > 0 ? <NativeTabs.Trigger.Badge>{String(unread)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
