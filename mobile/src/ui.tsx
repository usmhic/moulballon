import { type Href, Link, router } from 'expo-router';
import {
  Children,
  type ComponentProps,
  type ComponentRef,
  type ReactNode,
  type Ref,
  isValidElement,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  type RefreshControlProps,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiFailure, explain, isOffline } from './api';
import { haptics } from './haptics';
import { Icon, type IconName } from './icon';
import { useApp } from './app-state';
import { useUi } from './ui-theme';

/** Android ripples and iOS dims, so a press feels like the rest of the phone. */
export function Touch({
  onPress,
  disabled,
  style,
  ripple,
  children,
  ref,
  ...rest
}: Omit<ComponentProps<typeof Pressable>, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  ripple?: string;
  children: ReactNode;
  ref?: Ref<View>;
}) {
  const { isDark } = useUi();
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      android_ripple={{
        color: ripple ?? (isDark ? 'rgba(255,255,255,0.14)' : 'rgba(21,33,26,0.1)'),
        foreground: true,
      }}
      style={({ pressed }) => [
        style,
        { opacity: disabled ? 0.45 : pressed && process.env.EXPO_OS !== 'android' ? 0.7 : 1 },
      ]}
      {...rest}
    >
      {children}
    </Pressable>
  );
}

export function Button({
  title,
  onPress,
  disabled,
  busy,
  icon,
  variant = 'primary',
  style,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  icon?: IconName;
  variant?: 'primary' | 'quiet' | 'danger';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, styles, brand } = useUi();
  const primary = variant === 'primary';
  const fg = primary ? brand.white : variant === 'danger' ? colors.danger : colors.pitch;
  return (
    <Touch
      // Without it the iPhone would read the icon's name out loud too.
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || busy, busy }}
      onPress={onPress}
      disabled={disabled || busy}
      ripple={primary ? 'rgba(255,255,255,0.2)' : undefined}
      style={[
        styles.button,
        {
          backgroundColor: primary
            ? colors.pitchFill
            : variant === 'danger'
              ? colors.dangerSoft
              : colors.soft,
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : icon ? (
        <Icon name={icon} size={19} color={fg} />
      ) : null}
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Touch>
  );
}

/**
 * A card that opens a page. On iOS, holding it shows a preview, and on iOS 18 and later the page
 * grows out of the card.
 */
export function CardLink({
  href,
  style,
  children,
}: {
  href: Href;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { styles } = useUi();
  return (
    <Link href={href} asChild>
      <Link.Trigger withAppleZoom>
        <Touch accessibilityRole="link" style={StyleSheet.flatten([styles.card, style])}>
          {children}
        </Touch>
      </Link.Trigger>
      <Link.Preview />
    </Link>
  );
}

/** A row of filters that scrolls sideways; one is always chosen. */
export function Chips<T extends string | undefined>({
  options,
  value,
  label,
  onChange,
}: {
  options: readonly T[];
  value: T;
  label: (option: T) => string;
  onChange: (option: T) => void;
}) {
  const { colors, styles, brand } = useUi();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
      style={{ marginHorizontal: -16, flexGrow: 0 }}
    >
      {options.map((option) => {
        const selected = option === value;
        return (
          <Touch
            key={option ?? 'all'}
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              haptics.select();
              onChange(option);
            }}
            style={[styles.chip, { backgroundColor: selected ? colors.pitchFill : colors.soft }]}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: selected ? '600' : '400',
                color: selected ? brand.white : colors.ink,
              }}
            >
              {label(option)}
            </Text>
          </Touch>
        );
      })}
    </ScrollView>
  );
}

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

/** What a field expects, or what is wrong with it. */
export function FieldNote({ hint, error }: { hint?: string; error?: string }) {
  const { colors, styles } = useUi();
  if (!hint && !error) return null;
  return (
    <Text
      accessibilityRole={error ? 'alert' : undefined}
      style={[styles.muted, { marginTop: 6 }, error ? { color: colors.danger } : null]}
    >
      {error ?? hint}
    </Text>
  );
}

/** A text field with a visible label above it, read out by screen readers. */
export function Field({
  label,
  optional,
  hint,
  error,
  ref,
  ...input
}: TextInputProps & {
  label: string;
  /** Says that it may stay empty. */
  optional?: boolean;
  hint?: string;
  error?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const { t } = useApp();
  const { colors, styles, rtl } = useUi();
  const [focused, setFocused] = useState(false);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => field.current!, []);
  return (
    <View>
      <Text style={styles.label} onPress={() => field.current?.focus()}>
        {label}
        {optional ? (
          <Text style={{ color: colors.muted, fontWeight: '400' }}> ({t('common.optional')})</Text>
        ) : null}
      </Text>
      <TextInput
        ref={field}
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.pitch}
        cursorColor={colors.pitch}
        clearButtonMode="while-editing"
        {...input}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[
          styles.input,
          input.multiline && { minHeight: 96, paddingVertical: 12, textAlignVertical: 'top' },
          { textAlign: rtl ? 'right' : 'left' },
          focused && { borderColor: colors.pitch },
          error ? { borderColor: colors.danger } : null,
        ]}
      />
      <FieldNote hint={hint} error={error} />
    </View>
  );
}

/**
 * A page with a form: it shrinks when the keyboard opens, so the field being filled in and the main
 * button stay in view. Android draws the keyboard over the app too, so both phones need it.
 */
export function FormPage({ children }: { children: ReactNode }) {
  const { styles } = useUi();
  const page = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  return (
    <View
      ref={page}
      style={styles.screen}
      // How far down the page starts: under a header, or at the top of the screen.
      onLayout={() => page.current?.measureInWindow((_x, y) => setTop(y))}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={top}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Pull to refresh, in the brand colour. */
export function Refresh(props: RefreshControlProps) {
  const { colors } = useUi();
  return (
    <RefreshControl
      tintColor={colors.pitch}
      colors={[colors.pitch]}
      progressBackgroundColor={colors.surface}
      {...props}
    />
  );
}

/** Actions that stay within reach of the thumb while the page scrolls. */
export function BottomBar({ children }: { children: ReactNode }) {
  const { styles } = useUi();
  const { bottom } = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingBottom: Math.max(bottom, 12) }]}>{children}</View>;
}

export function Loading() {
  const { colors, styles } = useUi();
  const { app } = useApp();
  return (
    <View style={[styles.screen, styles.center]}>
      <ActivityIndicator size="large" color={colors.pitch} accessibilityLabel={app.loading} />
    </View>
  );
}

/** An empty list or a lost connection: one picture, one sentence, one action. */
export function Message({
  icon,
  color,
  title,
  text,
  children,
  action,
}: {
  icon: IconName;
  color?: string;
  title: string;
  text?: string;
  children?: ReactNode;
  action?: { title: string; onPress: () => void };
}) {
  const { colors, styles } = useUi();
  return (
    <View style={[styles.center, { flexGrow: 1, padding: 32, gap: 16 }]}>
      <Icon name={icon} size={52} color={color ?? colors.muted} />
      <Text style={[styles.h3, { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[styles.muted, { textAlign: 'center' }]}>{text}</Text> : null}
      {children}
      {action ? <Button variant="quiet" title={action.title} onPress={action.onPress} /> : null}
    </View>
  );
}

/** Something the page needs did not come: say why, and offer to try again. */
export function LoadFailed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useApp();
  const { styles } = useUi();
  const offline = isOffline(error);
  // Reached from a link or a notification without being signed in; the page loads again afterwards.
  const stranger = error instanceof ApiFailure && error.status === 401;
  return (
    <View style={styles.screen}>
      <Message
        icon={offline ? 'offline' : 'alert'}
        title={offline ? t('offline.title') : explain(t, error)}
        text={offline ? t('offline.text') : undefined}
        action={
          stranger
            ? { title: t('nav.login'), onPress: () => router.push('/login') }
            : { title: t('common.retry'), onPress: onRetry }
        }
      />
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

/** One picture-sized number with what it counts. */
export function Stats({ items }: { items: { value: number; label: string }[] }) {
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
          <Text style={styles.number}>{value}</Text>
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

/** Round buttons for the header. */
export function HeaderButton({
  icon,
  label,
  badge = 0,
  onPress,
}: {
  icon: IconName;
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  const { colors, brand } = useUi();
  return (
    <Touch
      accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
      onPress={onPress}
      hitSlop={6}
      style={{
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={22} color={colors.pitch} />
      {badge > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: 6,
            end: 7,
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: brand.bib,
          }}
        />
      ) : null}
    </Touch>
  );
}

/** At the end of a list while the next part is on its way. */
export function ListEnd({ loading }: { loading: boolean }) {
  const { colors } = useUi();
  if (!loading) return null;
  return <ActivityIndicator size="large" color={colors.pitch} style={{ padding: 24 }} />;
}

/** What went wrong with the last action, if anything did. */
export function Problem({ error }: { error: unknown }) {
  const { t } = useApp();
  return error ? <Notice tone="danger" icon="alert" text={explain(t, error)} /> : null;
}

/** A page of the player's own, opened by a visitor. */
export function SignInFirst() {
  return <LoadFailed error={new ApiFailure(401, 'unauthorized', '')} onRetry={() => undefined} />;
}
