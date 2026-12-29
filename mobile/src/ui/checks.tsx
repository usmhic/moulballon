import { Text, View } from 'react-native';
import { haptics } from '@/device/haptics';
import { Touch } from './press';
import { useUi } from './use-ui';

/** As many of these as someone wants, side by side. */
export function Checks<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: readonly T[];
  onChange: (value: T[]) => void;
}) {
  const { colors, styles, brand } = useUi();
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.wrap}>
        {options.map((option) => {
          const selected = value.includes(option.value);
          return (
            <Touch
              key={option.value}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              onPress={() => {
                haptics.select();
                onChange(
                  selected
                    ? value.filter((other) => other !== option.value)
                    : [...value, option.value],
                );
              }}
              style={[styles.chip, { backgroundColor: selected ? colors.pitchFill : colors.soft }]}
            >
              <Text style={{ color: selected ? brand.white : colors.ink, fontSize: 15 }}>
                {option.label}
              </Text>
            </Touch>
          );
        })}
      </View>
    </View>
  );
}
