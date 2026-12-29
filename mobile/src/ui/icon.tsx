import { type SymbolViewProps, SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import { useUi } from './use-ui';

/** SF Symbols on iOS, Material Symbols on Android: the icons each phone uses everywhere else. */
export const ICONS = {
  add: { ios: 'plus', android: 'add', web: 'add' },
  alert: { ios: 'exclamationmark.circle', android: 'error', web: 'error' },
  ball: { ios: 'soccerball', android: 'sports_soccer', web: 'sports_soccer' },
  bell: { ios: 'bell', android: 'notifications', web: 'notifications' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  camera: { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
  card: { ios: 'creditcard', android: 'credit_card', web: 'credit_card' },
  cash: { ios: 'banknote', android: 'payments', web: 'payments' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  chart: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  delete: { ios: 'trash', android: 'delete', web: 'delete' },
  directions: {
    ios: 'arrow.triangle.turn.up.right.diamond',
    android: 'directions',
    web: 'directions',
  },
  done: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  down: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
  door: { ios: 'moon.zzz', android: 'event_busy', web: 'event_busy' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  group: { ios: 'person.3', android: 'groups', web: 'groups' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  language: { ios: 'globe', android: 'language', web: 'language' },
  link: { ios: 'link', android: 'link', web: 'link' },
  location: { ios: 'location', android: 'my_location', web: 'my_location' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  // The mirrored names follow the reading direction of the app.
  next: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  offline: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  people: { ios: 'person.2', android: 'group', web: 'group' },
  person: { ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' },
  photo: { ios: 'photo', android: 'image', web: 'image' },
  phone: { ios: 'phone', android: 'call', web: 'call' },
  pin: { ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' },
  pitch: { ios: 'sportscourt', android: 'stadium', web: 'stadium' },
  repeat: { ios: 'repeat', android: 'event_repeat', web: 'event_repeat' },
  search: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  share: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
  signOut: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  thumb: { ios: 'hand.thumbsup', android: 'thumb_up', web: 'thumb_up' },
  venue: { ios: 'building.2', android: 'domain', web: 'domain' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
}) {
  const { colors, rtl } = useUi();
  // The phone would follow its own language here, not the one chosen in the app.
  const flip = rtl && name === 'next';
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={color ?? colors.ink}
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
    />
  );
}
