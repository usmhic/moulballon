import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { Booking, Game, Participant, Player, Venue } from '#lib/api/types.js';
import {
  avatarColour,
  dateTime,
  initials,
  intl,
  km,
  money,
  moroccoZone,
  time,
  weekdayOf,
} from '#lib/format.js';
import { useApp } from './app-state';
import { Icon } from './icon';
import { CardLink, Row, Tag } from './ui';
import { useUi } from './ui-theme';

/** A player's photo, or their initials on their own colour. */
export function Avatar({
  name,
  url,
  size = 40,
}: {
  name: string;
  url: string | null;
  size?: number;
}) {
  const { brand } = useUi();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (url) return <Image source={url} style={shape} contentFit="cover" transition={150} />;
  return (
    <View
      style={[
        shape,
        { alignItems: 'center', justifyContent: 'center', backgroundColor: avatarColour(name) },
      ]}
    >
      <Text
        allowFontScaling={false}
        style={{ color: brand.white, fontWeight: '600', fontSize: Math.round(size * 0.38) }}
      >
        {initials(name)}
      </Text>
    </View>
  );
}

/** The logo's ball, for grounds as dark as its tile. */
export function BallMark({ size = 40 }: { size?: number }) {
  const { brand } = useUi();
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path
        fill={brand.white}
        stroke={brand.white}
        strokeWidth={1.6}
        strokeLinejoin="round"
        d="M52.21 27.52A20.7 20.7 0 0 1 45.72 47.5Q40.56 41.91 39.36 34.39Q44.75 29.02 52.21 27.52ZM42.51 49.84A20.7 20.7 0 0 1 21.49 49.84Q25.22 43.2 32 39.74Q38.78 43.2 42.51 49.84ZM18.28 47.5A20.7 20.7 0 0 1 11.79 27.52Q19.25 29.02 24.64 34.39Q23.44 41.91 18.28 47.5ZM13.02 23.75A20.7 20.7 0 0 1 30.02 11.4Q30.9 18.95 27.45 25.74Q19.93 26.92 13.02 23.75Z"
      />
      <Path
        fill={brand.bib}
        stroke={brand.bib}
        strokeWidth={1.6}
        strokeLinejoin="round"
        d="M33.98 11.4A20.7 20.7 0 0 1 50.98 23.75Q44.07 26.92 36.55 25.74Q33.1 18.95 33.98 11.4Z"
      />
    </Svg>
  );
}

/** A venue's photo, or a pitch seen from above until it has one. */
export function PitchPicture({
  url,
  style,
}: {
  url?: string | null;
  style?: StyleProp<ViewStyle>;
}) {
  const { brand } = useUi();
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: brand.grass[1] }, style]}>
      {url ? (
        <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      ) : (
        <Svg
          style={StyleSheet.absoluteFill}
          width="100%"
          height="100%"
          viewBox="0 0 320 180"
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient id="grass" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={brand.grass[0]} />
              <Stop offset="1" stopColor={brand.grass[1]} />
            </LinearGradient>
          </Defs>
          <Rect width="320" height="180" fill="url(#grass)" />
          <G fill={brand.white} opacity={0.06}>
            {[0, 80, 160, 240].map((x) => (
              <Rect key={x} x={x} width="40" height="180" />
            ))}
          </G>
          <G stroke={brand.white} strokeOpacity={0.35} strokeWidth={2} fill="none">
            <Path d="M20 18h280v144H20zM160 18v144M20 54h38v72H20M300 54h-38v72h38" />
            <Circle cx="160" cy="90" r="28" />
          </G>
        </Svg>
      )}
    </View>
  );
}

/** One segment per player. The first free one is orange, like the free panel in the logo. */
export function SpotsBar({
  game,
  large,
}: {
  game: Pick<Game, 'playersCount' | 'maxPlayers' | 'waitlistCount'>;
  large?: boolean;
}) {
  const { t } = useApp();
  const { colors, brand } = useUi();
  const { playersCount: count, maxPlayers: max, waitlistCount } = game;
  const left = Math.max(0, max - count);
  const size = large ? 15 : 13;
  const status =
    left > 0
      ? t('game.spotsLeft', { n: left })
      : waitlistCount > 0
        ? t('game.waitlistCount', { n: waitlistCount })
        : t('game.full');
  return (
    <View style={{ gap: large ? 9 : 7 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ color: colors.muted, fontSize: size }}>
          {t('game.playersOf', { count, max })}
        </Text>
        <Text
          style={{
            color: left > 0 ? colors.pitch : colors.warning,
            fontSize: size,
            fontWeight: '600',
          }}
        >
          {status}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 3, height: large ? 9 : 6 }}>
        {Array.from({ length: max }, (_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              borderRadius: 999,
              backgroundColor:
                i < count
                  ? left > 0
                    ? colors.taken
                    : brand.sun
                  : i === count
                    ? brand.bib
                    : colors.line,
            }}
          />
        ))}
      </View>
    </View>
  );
}

function Place({ text, distance }: { text: string; distance: number | null }) {
  const { locale } = useApp();
  const { colors, styles } = useUi();
  return (
    <View style={[styles.row, { gap: 5 }]}>
      <Icon name="pin" size={15} color={colors.muted} />
      <Text style={[styles.muted, { flexShrink: 1 }]} numberOfLines={1}>
        {text}
      </Text>
      {distance != null ? <Text style={styles.muted}>· {km(distance, locale)}</Text> : null}
    </View>
  );
}

export function GameCard({ game }: { game: Game }) {
  const { t, locale } = useApp();
  const { styles } = useUi();
  return (
    <CardLink
      href={{ pathname: '/games/[id]', params: { id: game.id } }}
      style={{ padding: 16, gap: 10 }}
    >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.eyebrow}>{dateTime(game.startsAt, locale)}</Text>
          <Text style={styles.h3} numberOfLines={2}>
            {game.title}
          </Text>
        </View>
        {game.myStatus ? (
          <Tag
            tone={game.myStatus === 'waitlisted' ? 'warning' : 'pitch'}
            text={t(`participant.${game.myStatus}`)}
          />
        ) : game.status !== 'open' ? (
          <Tag tone="danger" text={t(`gameStatus.${game.status}`)} />
        ) : null}
      </View>
      <Place text={game.venueName ?? game.locationName} distance={game.distanceKm} />
      <View style={styles.wrap}>
        <Tag tone="pitch" text={game.format} />
        <Tag text={t(`skill.${game.skillLevel}`)} />
        {game.groupName ? <Tag text={game.groupName} /> : null}
        <Tag
          text={
            game.pricePerPlayerCents > 0
              ? money(game.pricePerPlayerCents, locale)
              : t('common.free')
          }
        />
      </View>
      <SpotsBar game={game} />
    </CardLink>
  );
}

export function VenueCard({ venue }: { venue: Venue }) {
  const { t, locale } = useApp();
  const { styles } = useUi();
  return (
    <CardLink href={{ pathname: '/venues/[id]', params: { id: venue.id } }}>
      <PitchPicture url={venue.coverPhotoUrl} style={{ height: venue.coverPhotoUrl ? 170 : 96 }} />
      <View style={{ padding: 16, gap: 8 }}>
        <Text style={styles.h3}>{venue.name}</Text>
        <Place text={venue.address} distance={venue.distanceKm} />
        <View style={[styles.row, { justifyContent: 'space-between', gap: 10 }]}>
          <View style={[styles.wrap, { flexShrink: 1 }]}>
            {venue.formats.map((format) => (
              <Tag key={format} tone="pitch" text={format} />
            ))}
          </View>
          {venue.minPriceCents != null ? (
            <Text style={[styles.body, { fontWeight: '600' }]}>
              {t('venue.fromPrice', { price: money(venue.minPriceCents, locale) })}
            </Text>
          ) : null}
        </View>
      </View>
    </CardLink>
  );
}

const TONES = {
  pending_payment: 'warning',
  confirmed: 'pitch',
  completed: 'plain',
  cancelled: 'danger',
  expired: 'plain',
  no_show: 'danger',
} as const satisfies Record<Booking['status'], string>;

export function BookingTag({ status }: { status: Booking['status'] }) {
  const { t } = useApp();
  return <Tag tone={TONES[status]} text={t(`bookingStatus.${status}`)} />;
}

/** A page of a wall calendar: the month over the day. */
export function DayTile({ iso }: { iso: string }) {
  const { locale } = useApp();
  const { colors, styles } = useUi();
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intl(locale), { timeZone: moroccoZone(iso), ...options }).format(
      new Date(iso),
    );
  return (
    <View
      style={{
        width: 56,
        borderRadius: 14,
        borderCurve: 'continuous',
        paddingVertical: 7,
        backgroundColor: colors.pitchSoft,
      }}
    >
      <Text
        numberOfLines={1}
        style={{ color: colors.pitch, fontSize: 12, fontWeight: '600', textAlign: 'center' }}
      >
        {part({ month: 'short' })}
      </Text>
      <Text style={[styles.number, { color: colors.pitch, fontSize: 21, lineHeight: 28 }]}>
        {part({ day: 'numeric' })}
      </Text>
    </View>
  );
}

export function BookingCard({ booking }: { booking: Booking }) {
  const { locale } = useApp();
  const { styles } = useUi();
  return (
    <CardLink
      href={{ pathname: '/bookings/[id]', params: { id: booking.id } }}
      style={{ padding: 14, flexDirection: 'row', gap: 14 }}
    >
      <DayTile iso={booking.startsAt} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.h3} numberOfLines={1}>
          {booking.venueName}
        </Text>
        <Text style={styles.muted}>
          {weekdayOf(booking.startsAt, locale)} · {time(booking.startsAt, locale)} –{' '}
          {time(booking.endsAt, locale)}
        </Text>
        <Text style={styles.muted}>
          {booking.pitchName} · {booking.pitchFormat} · {money(booking.priceCents, locale)}
        </Text>
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <BookingTag status={booking.status} />
        </View>
      </View>
    </CardLink>
  );
}

/** A player in a list, with how they play. */
export function PlayerRow({
  player,
  note,
  trailing,
  buttons,
  onPress,
}: {
  player: Pick<Player | Participant, 'displayName' | 'avatarUrl' | 'skillLevel' | 'positions'>;
  /** In place of how they play. */
  note?: string;
  trailing?: ReactNode;
  buttons?: ReactNode;
  onPress?: () => void;
}) {
  const { t } = useApp();
  const style = [
    t(`skill.${player.skillLevel}`),
    ...player.positions.map((position) => t(`position.${position}`)),
  ].join(' · ');
  return (
    <Row
      leading={<Avatar name={player.displayName} url={player.avatarUrl} />}
      title={player.displayName}
      note={note ?? style}
      trailing={trailing}
      buttons={buttons}
      onPress={onPress}
    />
  );
}
