import { Text, View } from 'react-native';
import type { Slot } from '#lib/api/types.js';
import { addDays, localDate, longDate, time, weekdayName } from '#lib/format.js';
import { haptics } from '@/device/haptics';
import { useApp } from '@/state/app-state';
import { Strip, Touch, useUi } from '@/ui';

const DAYS = 14;

/** The next two weeks, one day each. */
export function DayStrip({ value, onChange }: { value: string; onChange: (day: string) => void }) {
  const { t, locale } = useApp();
  const { colors, styles, brand } = useUi();
  const today = localDate();
  const name = (day: string, i: number) =>
    i === 0
      ? t('common.today')
      : i === 1
        ? t('common.tomorrow')
        : weekdayName(new Date(`${day}T12:00:00Z`).getUTCDay(), locale, 'short');
  return (
    <Strip>
      {Array.from({ length: DAYS }, (_, i) => addDays(today, i)).map((day, i) => {
        const selected = day === value;
        const color = selected ? brand.white : colors.ink;
        return (
          <Touch
            key={day}
            testID={`day-${i}`}
            accessibilityLabel={longDate(`${day}T12:00:00Z`, locale)}
            accessibilityState={{ selected }}
            onPress={() => {
              haptics.select();
              onChange(day);
            }}
            style={{
              minWidth: 62,
              alignItems: 'center',
              borderRadius: 14,
              borderCurve: 'continuous',
              overflow: 'hidden',
              paddingHorizontal: 10,
              paddingVertical: 8,
              backgroundColor: selected ? colors.pitchFill : colors.soft,
            }}
          >
            <Text style={{ color, fontSize: 13 }}>{name(day, i)}</Text>
            <Text style={[styles.number, { color, fontSize: 19, lineHeight: 26 }]}>
              {Number(day.slice(8))}
            </Text>
          </Touch>
        );
      })}
    </Strip>
  );
}

const cell = { flexBasis: '22%', flexGrow: 1 } as const;

/** The times of a day, four to a row. Those that are taken are struck through. */
export function SlotGrid({
  slots,
  value,
  onChange,
}: {
  slots: readonly Slot[];
  value: string | null;
  onChange: (startsAt: string) => void;
}) {
  const { locale } = useApp();
  const { colors, brand } = useUi();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {slots.map((slot) => {
        const selected = slot.startsAt === value;
        const color = selected ? brand.white : slot.available ? colors.ink : colors.muted;
        return (
          <Touch
            key={slot.startsAt}
            accessibilityState={{ selected, disabled: !slot.available }}
            disabled={!slot.available}
            onPress={() => {
              haptics.select();
              onChange(slot.startsAt);
            }}
            style={{
              ...cell,
              minHeight: 46,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 12,
              borderCurve: 'continuous',
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: selected ? colors.pitchFill : colors.line,
              backgroundColor: selected ? colors.pitchFill : colors.surface,
            }}
          >
            <Text
              style={{
                color,
                fontSize: 16,
                fontWeight: '600',
                fontVariant: ['tabular-nums'],
                textDecorationLine: slot.available ? 'none' : 'line-through',
              }}
            >
              {time(slot.startsAt, locale)}
            </Text>
          </Touch>
        );
      })}
      {/* Keeps the last line as wide as the others. */}
      {[1, 2, 3].map((n) => (
        <View key={n} style={cell} />
      ))}
    </View>
  );
}
