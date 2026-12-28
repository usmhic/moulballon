import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useUi } from './use-ui';

/** Two to four choices side by side, in the phone's own control. */
export function Segments<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors, isDark } = useUi();
  return (
    <SegmentedControl
      values={options.map((option) => option.label)}
      selectedIndex={options.findIndex((option) => option.value === value)}
      appearance={isDark ? 'dark' : 'light'}
      // The iPhone's selected segment is white, like everywhere else on it.
      tintColor={process.env.EXPO_OS === 'android' ? colors.pitchFill : undefined}
      onChange={(e) => {
        const chosen = options[e.nativeEvent.selectedSegmentIndex];
        if (chosen) onChange(chosen.value);
      }}
    />
  );
}
