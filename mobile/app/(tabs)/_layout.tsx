import { NativeTabs } from 'expo-router/native-tabs';
import { useApp } from '@/app-state';
import { useUi } from '@/ui-theme';

/** The system's own tab bar: Liquid Glass on iOS 26, Material on Android. */
export default function TabsLayout() {
  const { t, unread } = useApp();
  const { colors, brand, rtl } = useUi();
  return (
    <NativeTabs
      tintColor={colors.pitch}
      badgeBackgroundColor={brand.bib}
      badgeTextColor={brand.night}
      minimizeBehavior="onScrollDown"
      // The iPhone would follow its own language here, not the one chosen in the app.
      unstable_nativeProps={{ direction: rtl ? 'rtl' : 'ltr' }}
      {...(process.env.EXPO_OS === 'android' && {
        labelVisibilityMode: 'labeled',
        backgroundColor: colors.surface,
        indicatorColor: colors.soft,
        iconColor: { default: colors.muted, selected: colors.pitch },
        labelStyle: { default: { color: colors.muted }, selected: { color: colors.pitch } },
      })}
    >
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
