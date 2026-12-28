import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useUi } from './use-ui';

export interface SegmentsProps<T> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Two to four choices side by side, in the phone's own control: here the iPhone's, white like everywhere on it. */
export function Segments<T extends string | number>({
  options,
  value,
  onChange,
}: SegmentsProps<T>) {
  const { isDark } = useUi();
  return (
    <SegmentedControl
      values={options.map((option) => option.label)}
      selectedIndex={options.findIndex((option) => option.value === value)}
      appearance={isDark ? 'dark' : 'light'}
      onChange={(e) => {
        const chosen = options[e.nativeEvent.selectedSegmentIndex];
        if (chosen) onChange(chosen.value);
      }}
    />
  );
}
