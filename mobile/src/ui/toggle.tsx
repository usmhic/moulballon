import { Switch, Text, View } from 'react-native';
import { haptics } from '@/device/haptics';
import { useUi } from './use-ui';

/** Something that is on or off, with the phone's own switch. */
export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { colors, styles } = useUi();
  return (
    <View style={[styles.between, { alignItems: 'center', minHeight: 44 }]}>
      <Text style={[styles.body, { flex: 1 }]}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={(next) => {
          haptics.select();
          onChange(next);
        }}
        trackColor={{ true: colors.pitchFill }}
        {...(process.env.EXPO_OS === 'android' && { thumbColor: colors.surface })}
      />
    </View>
  );
}
