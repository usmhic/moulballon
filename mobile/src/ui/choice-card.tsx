import { Text, View } from 'react-native';
import { Icon, type IconName } from './icon';
import { Touch } from './press';
import { useUi } from './use-ui';

/** One of a few large answers to a question, each with a line that says what it leads to. */
export function ChoiceCard({
  icon,
  title,
  hint,
  onPress,
}: {
  icon: IconName;
  title: string;
  hint: string;
  onPress: () => void;
}) {
  const { colors, styles } = useUi();
  return (
    <Touch
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}
      style={[styles.card, styles.row, { padding: 18, gap: 16 }]}
    >
      <View
        style={[
          styles.center,
          { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.pitchSoft },
        ]}
      >
        <Icon name={icon} size={26} color={colors.pitch} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.h3}>{title}</Text>
        <Text style={styles.muted}>{hint}</Text>
      </View>
      <Icon name="next" size={18} color={colors.muted} />
    </Touch>
  );
}
