import type { NativeStackNavigationOptions } from 'expo-router';
import { useUi } from './use-ui';

/** Native headers in the brand's colours. The system draws the back button, titles and search. */
export function useScreenOptions(): NativeStackNavigationOptions {
  const { colors, styles } = useUi();
  return {
    headerStyle: { backgroundColor: colors.ground },
    headerTintColor: colors.pitch,
    headerShadowVisible: false,
    headerTitleStyle: { color: colors.ink, fontFamily: styles.h2.fontFamily },
    headerBackButtonDisplayMode: 'minimal',
    contentStyle: { backgroundColor: colors.ground },
  };
}
