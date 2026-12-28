import { Text, View } from 'react-native';
import { haptics } from '@/device/haptics';
import { Icon } from './icon';
import { FieldNote } from './field';
import { Touch } from './press';
import { useUi } from './use-ui';

/** A small whole number, one more or one less at a time. */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  error,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  error?: string;
}) {
  const { colors, styles } = useUi();
  const step = (by: number) => {
    const next = Math.min(max, Math.max(min, value + by));
    if (next === value) return;
    haptics.select();
    onChange(next);
  };
  const button = (icon: 'add' | 'minus', by: number, disabled: boolean) => (
    <Touch
      accessibilityElementsHidden
      importantForAccessibility="no"
      disabled={disabled}
      onPress={() => step(by)}
      style={[
        styles.center,
        {
          width: 46,
          height: 46,
          borderRadius: 23,
          overflow: 'hidden',
          backgroundColor: colors.soft,
        },
      ]}
    >
      <Icon name={icon} size={20} color={colors.pitch} />
    </Touch>
  );
  return (
    <View>
      <View
        style={[styles.row, { justifyContent: 'space-between', gap: 12 }]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ now: value, min, max, text: String(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <Text style={[styles.label, { marginBottom: 0, flex: 1 }]}>{label}</Text>
        <View style={[styles.row, { gap: 6 }]}>
          {button('minus', -1, value <= min)}
          <Text style={[styles.number, { minWidth: 44 }]}>{value}</Text>
          {button('add', 1, value >= max)}
        </View>
      </View>
      <FieldNote error={error} />
    </View>
  );
}
