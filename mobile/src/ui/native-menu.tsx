import { MenuView } from '@expo/ui/community/menu';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useUi } from './use-ui';

export interface Option<T extends string> {
  value: T;
  label: string;
}

export interface NativeMenuProps {
  title: string;
  options: readonly Option<string>[];
  value: string | undefined;
  onChoose: (value: string) => void;
  style?: StyleProp<ViewStyle>;
  /** What opens the menu. */
  children: ReactNode;
}

/** The iPhone's menu. Android has its own, in native-menu.android.tsx. */
export function NativeMenu({ title, options, value, onChoose, style, children }: NativeMenuProps) {
  const { isDark } = useUi();
  return (
    <MenuView
      title={title}
      colorScheme={isDark ? 'dark' : 'light'}
      style={style}
      actions={options.map((option) => ({
        id: option.value,
        title: option.label,
        state: option.value === value ? 'on' : 'off',
      }))}
      onPressAction={({ nativeEvent }) => onChoose(nativeEvent.event)}
    >
      {children}
    </MenuView>
  );
}
