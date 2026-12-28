import { type ComponentRef, type Ref, useImperativeHandle, useRef, useState } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';
import { useApp } from '@/state/app-state';
import { useUi } from './use-ui';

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
