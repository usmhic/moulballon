import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import type { User } from '#lib/api/types.js';
import { type Locale, localeNames, locales } from '#lib/i18n/translate.js';
import { api, ask } from '@/api';
import { useApp } from '@/app-state';
import { Avatar, BallMark, BookingCard, GameCard } from '@/cards';
import { webUrl } from '@/links';
import { Select } from '@/menu';
import { Button, LoadFailed, Refresh, Row, Rows, Section, Stats } from '@/ui';
import { useUi } from '@/ui-theme';
import { useLoad } from '@/use-load';

export default function Me() {
  const { user } = useApp();
  return user ? <Player key={user.id} user={user} /> : <Visitor />;
}

function Language() {
  const { t, locale, setLocale } = useApp();
  return (
    <Section>
      <Select<Locale>
        label={t('nav.language')}
        options={locales.map((value) => ({ value, label: localeNames[value] }))}
        value={locale}
        onChange={setLocale}
      />
    </Section>
  );
}

function Visitor() {
  const { t, app } = useApp();
  const { styles, brand } = useUi();
  return (
    <ScrollView
      style={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.page}
    >
      <View
        style={[
          styles.card,
          { backgroundColor: brand.tile, padding: 22, gap: 12, alignItems: 'flex-start' },
        ]}
      >
        <BallMark size={64} />
        <Text accessibilityRole="header" style={[styles.h1, { color: brand.white }]}>
          {t('home.hero.title')}
        </Text>
        <Text style={[styles.body, { color: brand.white }]}>{app.signInMe}</Text>
      </View>
      <Button title={t('nav.login')} onPress={() => router.push('/login')} />
      <Button
        variant="quiet"
        title={t('nav.register')}
        onPress={() => router.push({ pathname: '/login', params: { mode: 'register' } })}
      />
      <Language />
    </ScrollView>
  );
}

function Player({ user }: { user: User }) {
  const { t, app, unread, signOut } = useApp();
  const { styles } = useUi();
  const load = useCallback(async () => {
    const [profile, games, bookings, connections] = await Promise.all([
      ask(api.GET('/v1/players/{id}', { params: { path: { id: user.id } } })),
      ask(api.GET('/v1/me/games', { params: { query: { limit: 3 } } })),
      ask(api.GET('/v1/me/bookings', { params: { query: { limit: 2 } } })),
      ask(api.GET('/v1/connections')),
    ]);
    return {
      profile,
      games: games.items,
      bookings: bookings.items,
      waiting: connections.filter((c) => c.status === 'pending' && !c.outgoing).length,
    };
  }, [user.id]);
  const { data, error, refreshing, refresh, reload } = useLoad(load);

  const confirmSignOut = () =>
    Alert.alert(t('nav.logout'), user.email, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('nav.logout'), style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <ScrollView
      style={styles.screen}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.page}
      refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
    >
      <Section>
        <View style={[styles.row, { gap: 14 }]}>
          <Avatar name={user.displayName} url={user.avatarUrl} size={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text accessibilityRole="header" style={styles.h2}>
              {t('me.hello', { name: user.displayName.split(' ')[0] ?? '' })}
            </Text>
            <Text style={styles.muted}>
              {[
                t(`skill.${user.skillLevel}`),
                ...user.positions.map((position) => t(`position.${position}`)),
              ].join(' · ')}
            </Text>
          </View>
        </View>
        {data ? (
          <Stats
            items={[
              { value: data.profile.gamesPlayed, label: t('player.games') },
              { value: data.profile.connectionsCount, label: t('connections.title') },
              {
                value: data.profile.endorsements.reduce((n, e) => n + e.count, 0),
                label: t('player.endorsements'),
              },
            ]}
          />
        ) : null}
      </Section>

      {error && !data ? <LoadFailed error={error} onRetry={reload} /> : null}
      {data?.games.length ? (
        <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={styles.h2}>
            {app.yourGames}
          </Text>
          {data.games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </View>
      ) : null}
      {data?.bookings.length ? (
        <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={styles.h2}>
            {t('bookings.title')}
          </Text>
          {data.bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} />
          ))}
        </View>
      ) : null}

      <Rows>
        <Row
          icon="bell"
          title={t('notifications.title')}
          value={unread ? String(unread) : undefined}
          onPress={() => router.push('/notifications')}
        />
        <Row icon="calendar" title={t('bookings.title')} onPress={() => router.push('/bookings')} />
        <Row
          icon="people"
          title={t('connections.title')}
          note={data?.waiting ? t('me.pendingConnections', { n: data.waiting }) : undefined}
          onPress={() => router.push('/connections')}
        />
        <Row icon="search" title={t('players.title')} onPress={() => router.push('/players')} />
      </Rows>
      <Rows>
        <Row
          icon="person"
          title={t('player.editProfile')}
          note={
            user.positions.length === 0 || !user.bio || !user.avatarUrl
              ? t('me.completeProfile')
              : undefined
          }
          onPress={() => router.push('/settings')}
        />
        <Row icon="lock" title={app.account} onPress={() => router.push('/account')} />
        {user.role === 'player' ? null : (
          <Row
            icon="venue"
            title={app.ownerSite}
            onPress={() => void WebBrowser.openBrowserAsync(webUrl('/owner'))}
          />
        )}
      </Rows>
      <Language />
      <Rows>
        <Row
          icon="signOut"
          danger
          title={t('nav.logout')}
          note={user.email}
          onPress={confirmSignOut}
        />
      </Rows>
    </ScrollView>
  );
}
