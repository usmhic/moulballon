import { Image } from 'expo-image';
import { useApp } from '@/state/app-state';
import { useUi } from './use-ui';

/** The drawings of brand/, made by scripts/icons.mjs, and how wide each is for its height. */
const LOGOS = {
  latin: {
    light: require('../../assets/logo.png'),
    dark: require('../../assets/logo-dark.png'),
    ratio: 294.16 / 64,
  },
  arabic: {
    light: require('../../assets/logo-ar.png'),
    dark: require('../../assets/logo-ar-dark.png'),
    ratio: 276.38 / 64,
  },
};

/** The name and the ball, in the script the player reads. `onDark` when what is behind is always dark. */
export function Logo({ height, onDark = false }: { height: number; onDark?: boolean }) {
  const { t } = useApp();
  const { isDark, rtl } = useUi();
  const { ratio, light, dark } = LOGOS[rtl ? 'arabic' : 'latin'];
  return (
    <Image
      source={isDark || onDark ? dark : light}
      accessibilityLabel={t('app.name')}
      contentFit="contain"
      style={{ height, width: height * ratio, maxWidth: '100%', alignSelf: 'flex-start' }}
    />
  );
}
