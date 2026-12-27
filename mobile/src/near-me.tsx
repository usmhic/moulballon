import { useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { useApp } from './app-state';
import { haptics } from './haptics';
import { Icon } from './icon';
import { type Position, findPosition } from './place';
import { Touch } from './ui';
import { useUi } from './ui-theme';

/** Turns a list into what is around the player, and back. */
export function NearMe({
  position,
  onChange,
}: {
  position: Position | null;
  onChange: (position: Position | null) => void;
}) {
  const { t, app } = useApp();
  const { colors, styles, brand } = useUi();
  const [busy, setBusy] = useState(false);
  const color = position ? brand.white : colors.ink;

  const toggle = async () => {
    haptics.select();
    if (position) return onChange(null);
    setBusy(true);
    const found = await findPosition(app, t('common.cancel'));
    setBusy(false);
    if (found) onChange(found);
  };

  return (
    <Touch
      accessibilityLabel={t('common.nearMe')}
      accessibilityState={{ selected: position !== null, busy }}
      disabled={busy}
      onPress={toggle}
      style={[styles.chip, { backgroundColor: position ? colors.pitchFill : colors.soft }]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Icon name="location" size={16} color={color} />
      )}
      <Text style={{ color, fontSize: 15, fontWeight: position ? '600' : '400' }}>
        {t('common.nearMe')}
      </Text>
    </Touch>
  );
}
