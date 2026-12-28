import {
  Host,
  SegmentedButton,
  SingleChoiceSegmentedButtonRow,
  Text,
} from '@expo/ui/jetpack-compose';
import type { SegmentsProps } from './segments';
import { brand } from './theme';
import { useUi } from './use-ui';

/** Material's segmented buttons. White words on the brand colour, in the dark too. */
export function Segments<T extends string | number>({
  options,
  value,
  onChange,
}: SegmentsProps<T>) {
  const { colors, isDark } = useUi();
  return (
    <Host matchContents={{ vertical: true }} colorScheme={isDark ? 'dark' : 'light'}>
      <SingleChoiceSegmentedButtonRow>
        {options.map((option) => (
          <SegmentedButton
            key={option.value}
            selected={option.value === value}
            onClick={() => onChange(option.value)}
            colors={{ activeContainerColor: colors.pitchFill, activeContentColor: brand.white }}
          >
            <SegmentedButton.Label>
              <Text>{option.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}
