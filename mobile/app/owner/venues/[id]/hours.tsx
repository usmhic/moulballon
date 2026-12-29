import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { VenueDetail } from '#lib/api/types.js';
import { weekdayName } from '#lib/format.js';
import { api, ask } from '@/api';
import { type Day, closingAt, longEnough, toClock, toHours, weekOf } from '@/domain/week';
import { useApp } from '@/state/app-state';
import { useAction } from '@/state/use-action';
import { useVenue } from '@/state/use-venue';
import {
  Button,
  Icon,
  LoadFailed,
  Loading,
  Page,
  Problem,
  Toggle,
  Touch,
  useUi,
  WhenField,
} from '@/ui';

export default function HoursPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: venue, error, reload } = useVenue(id);
  if (!venue) return error ? <LoadFailed error={error} onRetry={reload} /> : <Loading />;
  return <Week venue={venue} />;
}

/** One day opens at a time; most venues set one and use it for all. */
function Week({ venue }: { venue: VenueDetail }) {
  const { t, app, locale } = useApp();
  const { colors, styles } = useUi();
  const [week, setWeek] = useState(() => weekOf(venue.hours));
  const [shown, setShown] = useState<number | null>(null);
  const { busy, error, run } = useAction();
  const change = (weekday: number, some: Partial<Day>) =>
    setWeek((now) => now.map((day) => (day.weekday === weekday ? { ...day, ...some } : day)));

  const save = () =>
    void run(async () => {
      await ask(
        api.PUT('/v1/venues/{id}/hours', {
          params: { path: { id: venue.id } },
          body: { hours: toHours(week) },
        }),
      );
      router.back();
    });

  return (
    <Page>
      <View style={styles.card}>
        {week.map((day, i) => {
          const { weekday, open, opensAt, closesAt } = day;
          const name = weekdayName(weekday, locale);
          const times = open ? `${opensAt} – ${toClock(closesAt)}` : t('venue.closed');
          const line = { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line };
          return (
            <View key={weekday} style={i > 0 && line}>
              <Touch
                accessibilityLabel={`${name}, ${times}`}
                accessibilityState={{ expanded: shown === weekday }}
                onPress={() => setShown(shown === weekday ? null : weekday)}
                style={[styles.row, { minHeight: 52, paddingHorizontal: 16, gap: 12 }]}
              >
                <Text style={[styles.h3, { flex: 1 }]}>{name}</Text>
                <Text style={open ? styles.body : styles.muted}>{times}</Text>
                <Icon name="down" size={14} color={colors.muted} />
              </Touch>
              {shown === weekday ? (
                <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}>
                  <Toggle
                    label={t('owner.pitch.active')}
                    value={open}
                    onChange={(next) => change(weekday, { open: next })}
                  />
                  {open ? (
                    <>
                      <WhenField
                        label={t('owner.hours.opens')}
                        mode="time"
                        value={`2026-01-01T${opensAt}`}
                        onChange={(value) => change(weekday, { opensAt: value.slice(11) })}
                      />
                      <WhenField
                        label={t('owner.hours.closes')}
                        mode="time"
                        value={`2026-01-01T${toClock(closesAt)}`}
                        onChange={(value) =>
                          change(weekday, { closesAt: closingAt(value.slice(11)) })
                        }
                        error={longEnough(day) ? undefined : t('field.invalid')}
                      />
                      <Button
                        variant="quiet"
                        title={app.sameEveryDay}
                        onPress={() => {
                          setWeek((now) =>
                            now.map((other) => ({ ...day, weekday: other.weekday })),
                          );
                          setShown(null);
                        }}
                      />
                    </>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      <Problem error={error} />
      <Button
        title={t('common.save')}
        busy={busy}
        disabled={!week.every(longEnough)}
        onPress={save}
      />
    </Page>
  );
}
