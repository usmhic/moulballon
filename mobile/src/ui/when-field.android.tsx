import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { casablancaToUtc, longDate, time } from '#lib/format.js';
import { useApp } from '@/state/app-state';
import { fromPicker, toPicker, withDate } from '@/domain/clock';
import { Icon } from './icon';
import { FieldNote } from './field';
import { Touch } from './press';
import { useUi } from './use-ui';
import type { WhenFieldProps } from './when-field';

/** Material's calendar and clock, each in its own window, as Android does. */
export function WhenField({ label, value, mode, min, max, error, onChange }: WhenFieldProps) {
  const { t, locale } = useApp();
  const { colors, styles } = useUi();
  const [open, setOpen] = useState<'date' | 'time' | null>(null);
  const instant = casablancaToUtc(value);

  const box = (part: 'date' | 'time', text: string, grow: number) => (
    <Touch
      accessibilityLabel={`${label}: ${text}`}
      onPress={() => setOpen(part)}
      style={[styles.input, styles.row, { flexGrow: grow, gap: 10, overflow: 'hidden' }]}
    >
      <Icon name={part === 'date' ? 'calendar' : 'clock'} size={18} color={colors.pitch} />
      <Text style={styles.body}>{text}</Text>
    </Touch>
  );

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {mode === 'datetime' ? box('date', longDate(instant, locale), 1) : null}
        {box('time', time(instant, locale), 0)}
      </View>
      <FieldNote error={error} />
      {open ? (
        <DateTimePicker
          value={toPicker(value)}
          mode={open}
          is24Hour
          minimumDate={open === 'date' && min ? toPicker(min) : undefined}
          maximumDate={open === 'date' && max ? toPicker(max) : undefined}
          accentColor={colors.pitch}
          negativeButton={{ label: t('common.cancel') }}
          onDismiss={() => setOpen(null)}
          onValueChange={(_event, date) => {
            const picked = fromPicker(date);
            setOpen(null);
            onChange(open === 'date' ? withDate(value, picked) : withDate(picked, value));
          }}
        />
      ) : null}
    </View>
  );
}
