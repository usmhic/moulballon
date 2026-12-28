import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';
import type { components } from '#lib/api/schema.js';
import { intl } from '#lib/format.js';
import { api, ask } from '@/api';
import { Avatar } from '@/parts/cards';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useLoad } from '@/state/use-load';
import {
  Button,
  Icon,
  LoadFailed,
  Loading,
  Page,
  Problem,
  Refresh,
  Rows,
  Section,
  Stats,
  Tag,
  Touch,
  useUi,
} from '@/ui';

type Skill = components['schemas']['EndorsementSkill'];

export default function PlayerPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale, user, meta, withAccount } = useApp();
  const { colors, styles, brand } = useUi();
  const load = useCallback(
    () => ask(api.GET('/v1/players/{id}', { params: { path: { id } } })),
    [id],
  );
  const { data: player, error, refreshing, refresh, reload } = useLoad(load);
  const action = useAction();
  if (!player) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const self = user?.id === player.id;
  const link = player.connection;
  const given = new Map(player.endorsements.map((e) => [e.skill, e]));
  const since = new Intl.DateTimeFormat(intl(locale), { month: 'long', year: 'numeric' }).format(
    new Date(player.createdAt),
  );

  /** Does something with this player, then shows them again. */
  const act = (request: () => Promise<unknown>) => {
    if (!withAccount()) return;
    void action.run(async () => {
      await request();
      await reload();
    });
  };
  const connection = link ? { params: { path: { id: link.id } } } : null;

  return (
    <Page refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}>
      <Section>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Avatar name={player.displayName} url={player.avatarUrl} size={92} />
          <Text accessibilityRole="header" style={[styles.h1, { textAlign: 'center' }]}>
            {player.displayName}
          </Text>
          <Text style={styles.muted}>{t('player.memberSince', { date: since })}</Text>
          <View style={[styles.wrap, { justifyContent: 'center' }]}>
            <Tag tone="pitch" text={t(`skill.${player.skillLevel}`)} />
            {player.positions.map((position) => (
              <Tag key={position} text={t(`position.${position}`)} />
            ))}
            {player.preferredFoot ? <Tag text={t(`foot.${player.preferredFoot}`)} /> : null}
          </View>
        </View>
        {player.bio ? <Text style={styles.body}>{player.bio}</Text> : null}
        <Stats
          items={[
            { value: player.gamesPlayed, label: t('player.games') },
            { value: player.experienceYears, label: t('player.yearsPlaying') },
            { value: player.connectionsCount, label: t('connections.title') },
          ]}
        />
        <Problem error={action.error} />
        {self ? (
          <Button
            variant="quiet"
            icon="edit"
            title={t('player.editProfile')}
            onPress={() => router.push('/settings')}
          />
        ) : !link || !connection ? (
          <Button
            icon="add"
            title={t('player.connect')}
            busy={action.busy}
            onPress={() =>
              act(() => ask(api.POST('/v1/connections', { body: { userId: player.id } })))
            }
          />
        ) : link.status === 'pending' && !link.outgoing ? (
          <Button
            icon="check"
            title={t('connections.accept')}
            busy={action.busy}
            onPress={() => act(() => ask(api.POST('/v1/connections/{id}/accept', connection)))}
          />
        ) : (
          <Button
            variant="quiet"
            icon={link.status === 'accepted' ? 'check' : 'clock'}
            title={t(link.status === 'accepted' ? 'player.connected' : 'player.requestSent')}
            busy={action.busy}
            onPress={() => router.push('/connections')}
          />
        )}
      </Section>

      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={styles.h2}>
          {t('player.endorsements')}
        </Text>
        <Text style={styles.muted}>
          {t(self ? 'player.endorsementsSelf' : 'player.endorsementsHint')}
        </Text>
      </View>
      <Rows>
        {(meta?.endorsementSkills ?? []).map((skill: Skill) => {
          const endorsement = given.get(skill);
          const mine = endorsement?.endorsedByMe ?? false;
          const one = { params: { path: { id: player.id, skill } } };
          return (
            <View
              key={skill}
              style={[styles.row, { gap: 14, minHeight: 54, paddingHorizontal: 16 }]}
            >
              <Text style={[styles.body, { flex: 1 }]}>{t(`endorse.${skill}`)}</Text>
              <Text style={[styles.body, { color: colors.muted, fontWeight: '600' }]}>
                {endorsement?.count ?? 0}
              </Text>
              {self ? null : (
                <Touch
                  accessibilityLabel={t('player.endorse', { skill: t(`endorse.${skill}`) })}
                  accessibilityState={{ selected: mine }}
                  disabled={action.busy}
                  onPress={() =>
                    act(() =>
                      ask(
                        mine
                          ? api.DELETE('/v1/players/{id}/endorsements/{skill}', one)
                          : api.PUT('/v1/players/{id}/endorsements/{skill}', one),
                      ),
                    )
                  }
                  style={[
                    styles.center,
                    {
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      overflow: 'hidden',
                      backgroundColor: mine ? colors.pitchFill : colors.soft,
                    },
                  ]}
                >
                  <Icon name="thumb" size={19} color={mine ? brand.white : colors.ink} />
                </Touch>
              )}
            </View>
          );
        })}
      </Rows>
    </Page>
  );
}
