import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { longDate, money, time } from '#lib/format.js';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { Avatar, PlayerRow, SpotsBar } from '@/cards';
import { sharePage } from '@/links';
import { openDirections } from '@/place';
import {
  BottomBar,
  Button,
  HeaderButton,
  LoadFailed,
  Loading,
  Notice,
  Problem,
  Refresh,
  Row,
  Rows,
  Section,
  Tag,
} from '@/ui';
import { useUi } from '@/ui-theme';
import { useAction } from '@/use-action';
import { useLoad } from '@/use-load';

export default function GamePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, app, locale, user, withAccount } = useApp();
  const { styles } = useUi();
  const path = { params: { path: { id } } };
  const load = useCallback(
    () => ask(api.GET('/v1/games/{id}', { params: { path: { id } } })),
    [id],
  );
  const { data: game, error, refreshing, refresh, reload, setData } = useLoad(load);
  const action = useAction();

  if (!game) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;

  const organiser = user?.id === game.organizerId;
  const open = game.status === 'open' && Date.parse(game.startsAt) > Date.now();
  const full = game.playersCount >= game.maxPlayers;
  const isIn = game.myStatus === 'joined' || game.myStatus === 'waitlisted';
  const end = new Date(Date.parse(game.startsAt) + game.durationMinutes * 60_000);
  const of = (status: 'joined' | 'waitlisted' | 'invited') =>
    game.participants.filter((p) => p.status === status);
  const waiting = of('waitlisted');
  const invited = game.myStatus || organiser ? of('invited') : [];

  const join = () => {
    if (!withAccount()) return;
    void action.run(async () => setData(await ask(api.POST('/v1/games/{id}/join', path))));
  };
  const leave = () =>
    Alert.alert(t('game.leave'), app.leaveConfirm, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('game.leave'),
        style: 'destructive',
        onPress: () =>
          void action.run(async () => {
            await ask(api.POST('/v1/games/{id}/leave', path));
            await reload();
          }),
      },
    ]);
  const cancel = () =>
    Alert.alert(t('game.cancel'), t('game.cancelConfirm'), [
      { text: t('common.notNow'), style: 'cancel' },
      {
        text: t('game.cancel'),
        style: 'destructive',
        onPress: () =>
          void action.run(async () => {
            await ask(api.POST('/v1/games/{id}/cancel', path));
            await reload();
          }),
      },
    ]);

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              icon="share"
              label={t('common.share')}
              onPress={() => sharePage(game.title, `/games/${game.id}`)}
            />
          ),
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.page}
        refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
      >
        <Section>
          <View style={styles.wrap}>
            <Tag tone="pitch" text={game.format} />
            <Tag text={t(`skill.${game.skillLevel}`)} />
            <Tag text={t(`visibility.${game.visibility}`)} />
            {game.status !== 'open' ? (
              <Tag tone="danger" text={t(`gameStatus.${game.status}`)} />
            ) : null}
          </View>
          <Text accessibilityRole="header" style={styles.h1}>
            {game.title}
          </Text>
          <SpotsBar game={game} large />
          <Problem error={action.error} />
          {game.status !== 'open' ? null : game.myStatus === 'joined' ? (
            <Notice icon="done" text={t('game.youAreIn')} />
          ) : game.myStatus === 'waitlisted' ? (
            <Notice tone="warning" icon="clock" text={t('game.youAreWaitlisted')} />
          ) : game.myStatus === 'invited' ? (
            <Notice icon="ball" text={t('game.youAreInvited')} />
          ) : null}
        </Section>

        <Rows>
          <Row
            icon="calendar"
            title={longDate(game.startsAt, locale)}
            note={`${time(game.startsAt, locale)} – ${time(end, locale)}`}
          />
          <Row
            icon="pin"
            title={game.venueName ?? game.locationName}
            note={t('game.directions')}
            onPress={() => openDirections(game, game.venueName ?? game.locationName)}
          />
          <Row
            icon="cash"
            title={
              game.pricePerPlayerCents > 0
                ? `${money(game.pricePerPlayerCents, locale)} ${t('common.perPlayer')}`
                : t('common.free')
            }
          />
          <Row
            leading={<Avatar name={game.organizerName} url={game.organizerAvatarUrl} size={30} />}
            title={game.organizerName}
            note={t('game.organizer')}
            onPress={() => router.push(`/players/${game.organizerId}`)}
          />
          {game.venueId ? (
            <Row
              icon="pitch"
              title={t('booking.viewVenue')}
              onPress={() => router.push(`/venues/${game.venueId}`)}
            />
          ) : null}
          {game.groupId && game.groupName ? (
            <Row
              icon="group"
              title={game.groupName}
              onPress={() => router.push(`/groups/${game.groupId}`)}
            />
          ) : null}
        </Rows>

        {game.description ? (
          <Section title={t('game.description')}>
            <Text style={styles.body}>{game.description}</Text>
          </Section>
        ) : null}

        {open && user && (game.myStatus === 'joined' || organiser) ? (
          <Rows>
            <Row
              icon="people"
              title={t('game.invite')}
              onPress={() => router.push(`/games/${game.id}/invite`)}
            />
            {organiser || user.role === 'admin' ? (
              <Row
                icon="edit"
                title={t('game.edit')}
                onPress={() => router.push(`/games/${game.id}/edit`)}
              />
            ) : null}
          </Rows>
        ) : null}

        <Rows title={`${t('game.participants')} (${game.playersCount}/${game.maxPlayers})`}>
          {of('joined').map((p) => (
            <PlayerRow
              key={p.userId}
              player={p}
              onPress={() => router.push(`/players/${p.userId}`)}
            />
          ))}
        </Rows>
        {waiting.length ? (
          <Rows title={t('game.waitlist')}>
            {waiting.map((p) => (
              <PlayerRow
                key={p.userId}
                player={p}
                onPress={() => router.push(`/players/${p.userId}`)}
              />
            ))}
          </Rows>
        ) : null}
        {invited.length ? (
          <Rows title={t('game.invitedList')}>
            {invited.map((p) => (
              <PlayerRow key={p.userId} player={p} />
            ))}
          </Rows>
        ) : null}

        {open && isIn && !organiser ? (
          <Button variant="danger" title={t('game.leave')} busy={action.busy} onPress={leave} />
        ) : null}
        {open && (organiser || user?.role === 'admin') ? (
          <Button variant="danger" title={t('game.cancel')} busy={action.busy} onPress={cancel} />
        ) : null}
      </ScrollView>
      {open && !isIn ? (
        <BottomBar>
          <Button
            style={{ flex: 1 }}
            title={!user ? t('game.signInToJoin') : full ? t('game.joinWaitlist') : t('game.join')}
            busy={action.busy}
            onPress={join}
          />
        </BottomBar>
      ) : null}
    </View>
  );
}
