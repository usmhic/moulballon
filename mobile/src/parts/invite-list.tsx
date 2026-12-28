import { useState } from 'react';
import type { Player } from '#lib/api/types.js';
import { haptics } from '@/device/haptics';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { BottomBar, Button, Icon, Message, Page, Problem, Rows, useUi } from '@/ui';
import { PlayerRow } from './cards';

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
  const { colors } = useUi();
  const [chosen, setChosen] = useState<string[]>([]);
  const { busy, error, run } = useAction();
  if (!players.length) return <Message icon="people" title={empty} />;

  const toggle = (id: string) => {
    haptics.select();
    setChosen((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));
  };

  return (
    <>
      <Page>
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
      </Page>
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
