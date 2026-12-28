import { type ReactNode, useState } from 'react';
import { type StyleProp, Text, View, type ViewStyle } from 'react-native';
import { haptics } from '@/device/haptics';
import { Icon } from './icon';
import { FieldNote } from './field';
import { useApp } from '@/state/app-state';
import { NativeMenu, type Option } from './native-menu';
import { useUi } from './use-ui';

interface MenuProps<T extends string> {
  /** What is being chosen. */
  label: string;
  options: readonly Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
}

/** One choice among many in the phone's own menu, opened from `children`. */
function Menu<T extends string>({
  label,
  options,
  value,
  onChange,
  style,
  children,
}: MenuProps<T> & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <NativeMenu
      title={label}
      style={style}
      options={options}
      value={value}
      onChoose={(id) => {
        const chosen = options.find((option) => option.value === id);
        if (!chosen || chosen.value === value) return;
        haptics.select();
        onChange(chosen.value);
      }}
    >
      {children}
    </NativeMenu>
  );
}

/** A filter that opens a menu. Green while it filters something: the first option is "any". */
export function MenuChip<T extends string>(props: MenuProps<T>) {
  const { colors, styles, brand } = useUi();
  const { label, options, value } = props;
  const chosen = options.find((option) => option.value === value) ?? options[0];
  const active = chosen !== undefined && chosen !== options[0];
  const color = active ? brand.white : colors.ink;
  return (
    <Menu {...props}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen?.label ?? ''}`}
        style={[styles.chip, { backgroundColor: active ? colors.pitchFill : colors.soft }]}
      >
        <Text style={{ color, fontSize: 15, fontWeight: active ? '600' : '400' }}>
          {chosen?.label ?? label}
        </Text>
        <Icon name="down" size={13} color={color} />
      </View>
    </Menu>
  );
}

/** The same choice in a form: a labelled box that opens the menu. */
export function Select<T extends string>({
  hint,
  error,
  ...props
}: MenuProps<T> & { hint?: string; error?: string }) {
  const { app } = useApp();
  const { colors, styles } = useUi();
  const { label, options, value } = props;
  const chosen = options.find((option) => option.value === value);
  // The native menu hugs what is inside it, so the box is told how wide the form is.
  const [width, setWidth] = useState<number>();
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Text style={styles.label}>{label}</Text>
      <Menu {...props} style={{ alignSelf: 'stretch' }}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${chosen?.label ?? ''}`}
          style={[
            styles.input,
            styles.row,
            { width },
            error ? { borderColor: colors.danger } : null,
          ]}
        >
          <Text
            style={[styles.body, { flex: 1 }, chosen ? null : { color: colors.muted }]}
            numberOfLines={1}
          >
            {chosen?.label ?? app.choose}
          </Text>
          <Icon name="down" size={15} color={colors.muted} />
        </View>
      </Menu>
      <FieldNote hint={hint} error={error} />
    </View>
  );
}
