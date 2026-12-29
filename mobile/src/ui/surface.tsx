import { Children, type ReactNode, isValidElement } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './icon';
import { Touch } from './press';
import { useUi } from './use-ui';

/** A labelled group on a card, like iOS grouped lists and Android cards. */
export function Section({
  title,
  children,
  style,
}: {
  title?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { styles } = useUi();
  return (
    <View style={[styles.section, style]}>
      {title ? (
        <Text accessibilityRole="header" style={styles.h2}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function Notice({
  icon,
  text,
  tone = 'info',
}: {
  icon: IconName;
  text: string;
  tone?: 'info' | 'warning' | 'danger';
}) {
  const { colors, styles } = useUi();
  const [background, color] = {
    info: [colors.pitchSoft, colors.pitch],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
  }[tone];
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.notice, { backgroundColor: background }]}
    >
      <Icon name={icon} size={18} color={color} />
      <Text style={{ flex: 1, color, fontSize: 14, lineHeight: 20, textAlign: 'left' }}>
        {text}
      </Text>
    </View>
  );
}

/** A few words on a coloured ground: a format, a level, a status. */
export function Tag({
  text,
  tone = 'plain',
}: {
  text: string;
  tone?: 'plain' | 'pitch' | 'warning' | 'danger' | 'sun';
}) {
  const { colors, styles, brand } = useUi();
  const [background, color] = {
    plain: [colors.soft, colors.ink],
    pitch: [colors.pitchSoft, colors.pitch],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    sun: [brand.sun, brand.night],
  }[tone];
  return (
    <View style={[styles.tag, { backgroundColor: background }]}>
      <Text style={{ color, fontSize: 13, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

/** A line of a list: opens a page, or only says something when it leads nowhere. */
export function Row({
  icon,
  title,
  note,
  value,
  leading,
  trailing,
  buttons,
  danger,
  onPress,
}: {
  icon?: IconName;
  title: string;
  note?: string;
  value?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Things to press beside the line, which screen readers find on their own. */
  buttons?: ReactNode;
  danger?: boolean;
  onPress?: () => void;
}) {
  const { colors, styles } = useUi();
  const content = (
    <>
      {leading ??
        (icon ? (
          <Icon name={icon} size={22} color={danger ? colors.danger : colors.pitch} />
        ) : null)}
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={[styles.body, danger && { color: colors.danger }]}>{title}</Text>
        {note ? <Text style={styles.muted}>{note}</Text> : null}
      </View>
      {value ? <Text style={styles.muted}>{value}</Text> : null}
      {trailing ??
        (onPress && !buttons ? <Icon name="next" size={15} color={colors.muted} /> : null)}
    </>
  );
  const style = [styles.row, { gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 9 }];
  if (!onPress)
    return (
      <View style={style}>
        {content}
        {buttons}
      </View>
    );
  const line = (
    <Touch
      onPress={onPress}
      accessibilityLabel={[title, note, value].filter(Boolean).join(', ')}
      style={[style, buttons ? { flex: 1, paddingEnd: 0 } : null]}
    >
      {content}
    </Touch>
  );
  if (!buttons) return line;
  return (
    <View style={[styles.row, { paddingEnd: 8 }]}>
      {line}
      {buttons}
    </View>
  );
}

/** Rows on one card, with a thin line between them. */
export function Rows({ title, children }: { title?: string; children: ReactNode }) {
  const { colors, styles } = useUi();
  const rows = Children.toArray(children);
  if (rows.length === 0) return null;
  return (
    <View style={{ gap: 10 }}>
      {title ? (
        <Text accessibilityRole="header" style={styles.h2}>
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>
        {rows.map((row, i) => (
          <View
            key={isValidElement(row) ? row.key : i}
            style={
              i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }
            }
          >
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Numbers side by side, each with what it counts. */
export function Stats({ items }: { items: { value: number | string; label: string }[] }) {
  const { colors, styles } = useUi();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map(({ value, label }) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}: ${value}`}
          style={{
            flex: 1,
            borderRadius: 14,
            borderCurve: 'continuous',
            backgroundColor: colors.ground,
            paddingVertical: 10,
            paddingHorizontal: 4,
          }}
        >
          <Text style={styles.number} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
          <Text
            numberOfLines={label.includes(' ') ? 2 : 1}
            adjustsFontSizeToFit
            style={[styles.muted, { fontSize: 12, textAlign: 'center' }]}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}
