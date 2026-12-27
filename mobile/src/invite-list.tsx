import { useState } from 'react';
import { ScrollView } from 'react-native';
import type { Player } from '#lib/api/types.js';
import { useApp } from './app-state';
import { PlayerRow } from './cards';
import { haptics } from './haptics';
import { Icon } from './icon';
import { BottomBar, Button, Message, Problem, Rows } from './ui';
import { useUi } from './ui-theme';
import { useAction } from './use-action';

export type Invitee = Pick<Player, 'id' | 'displayName' | 'avatarUrl' | 'skillLevel' | 'positions'>;

/** Ticks players from the connections, then invites them all at once. */
export function InviteList({
  players,
  empty,
  submit,
}: {
  players: Invitee[];
  empty: string;
  submit: (ids: string[]) => Promise<void>;
}) {
  const { t } = useApp();
  const { colors, styles } = useUi();
  const [chosen, setChosen] = useState<string[]>([]);
  const { busy, error, run } = useAction();
  if (!players.length) return <Message icon="people" title={empty} />;

  const toggle = (id: string) => {
    haptics.select();
    setChosen((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));
  };

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.screen}
        contentContainerStyle={styles.page}
      >
        <Problem error={error} />
        <Rows>
          {players.map((player) => (
            <PlayerRow
              key={player.id}
              player={player}
              onPress={() => toggle(player.id)}
              trailing={
                chosen.includes(player.id) ? (
                  <Icon name="done" size={26} color={colors.pitch} />
                ) : (
                  <Icon name="add" size={22} color={colors.muted} />
                )
              }
            />
          ))}
        </Rows>
      </ScrollView>
      <BottomBar>
        <Button
          style={{ flex: 1 }}
          title={
            chosen.length ? `${t('game.sendInvites')} (${chosen.length})` : t('game.sendInvites')
          }
          disabled={!chosen.length}
          busy={busy}
          onPress={() => void run(() => submit(chosen))}
        />
      </BottomBar>
    </>
  );
}
