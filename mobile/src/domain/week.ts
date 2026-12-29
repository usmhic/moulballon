import type { OpeningHours } from '#lib/api/types.js';

/** One day in the form for opening hours. A closed day keeps its times, for when it opens again. */
export interface Day {
  /** As in JavaScript: Sunday is 0. */
  weekday: number;
  open: boolean;
  /** "09:00". */
  opensAt: string;
  /** "24:00" for midnight. */
  closesAt: string;
}

const USUAL = { opensAt: '09:00', closesAt: '24:00' };

/** The week from Monday to Sunday. A venue without hours yet starts with the usual ones, every day. */
export function weekOf(hours: readonly OpeningHours[]): Day[] {
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    const day = hours.find((h) => h.weekday === weekday);
    return {
      weekday,
      open: hours.length === 0 || day !== undefined,
      opensAt: day?.opensAt ?? USUAL.opensAt,
      closesAt: day?.closesAt ?? USUAL.closesAt,
    };
  });
}

const minutes = (time: string) => {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return hour * 60 + minute;
};

/** Whether a day lasts at least the hour that the shortest booking takes. */
export const longEnough = (day: Day): boolean =>
  !day.open || minutes(day.closesAt) - minutes(day.opensAt) >= 60;

/** What the API keeps: only the days that are open. */
export const toHours = (week: readonly Day[]): OpeningHours[] =>
  week
    .filter((day) => day.open)
    .map(({ weekday, opensAt, closesAt }) => ({ weekday, opensAt, closesAt }));

/** The clock shows midnight as 00:00, which is the end of the day when a venue closes then. */
export const toClock = (time: string): string => (time === '24:00' ? '00:00' : time);
export const closingAt = (clock: string): string => (clock === '00:00' ? '24:00' : clock);
