import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { Text, View } from 'react-native';
import { intl } from '#lib/format.js';
import { useApp } from './app-state';
import { fromPicker, toPicker } from './clock';
import { FieldNote } from './ui';
import { useUi } from './ui-theme';

export interface WhenFieldProps {
  label: string;
  /** Moroccan time, "YYYY-MM-DDTHH:MM". */
  value: string;
  mode: 'datetime' | 'time';
  min?: string;
  max?: string;
  error?: string;
  onChange: (value: string) => void;
}

/** The iPhone's compact date and time. Android has its own, in when-field.android.tsx. */
export function WhenField({ label, value, mode, min, max, error, onChange }: WhenFieldProps) {
  const { locale } = useApp();
  const { colors, styles, isDark } = useUi();
  return (
    <View>
      <View style={[styles.row, { justifyContent: 'space-between', gap: 12, minHeight: 50 }]}>
        <Text style={[styles.label, { marginBottom: 0 }]}>{label}</Text>
        <DateTimePicker
          value={toPicker(value)}
          mode={mode}
          display="compact"
          minimumDate={min ? toPicker(min) : undefined}
          maximumDate={max ? toPicker(max) : undefined}
          locale={intl(locale).replace('-', '_')}
          accentColor={colors.pitch}
          themeVariant={isDark ? 'dark' : 'light'}
          onValueChange={(_event, date) => onChange(fromPicker(date))}
        />
      </View>
      <FieldNote error={error} />
    </View>
  );
}
