import type { NativeTabsProps } from 'expo-router/native-tabs';
import { useUi } from './use-ui';

/** The system's own tab bar in the brand's colours: Liquid Glass on iOS 26, Material on Android. */
export function useTabBar(): Omit<NativeTabsProps, 'children'> {
  const { colors, brand, rtl } = useUi();
  return {
    tintColor: colors.pitch,
    badgeBackgroundColor: brand.bib,
    badgeTextColor: brand.night,
    minimizeBehavior: 'onScrollDown',
    // The iPhone would follow its own language here, not the one chosen in the app.
    unstable_nativeProps: { direction: rtl ? 'rtl' : 'ltr' },
    ...(process.env.EXPO_OS === 'android' && {
      labelVisibilityMode: 'labeled',
      backgroundColor: colors.surface,
      indicatorColor: colors.soft,
      iconColor: { default: colors.muted, selected: colors.pitch },
      labelStyle: { default: { color: colors.muted }, selected: { color: colors.pitch } },
    }),
  };
}
