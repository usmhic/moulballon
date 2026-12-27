// Formatting helpers. Every date is shown in Morocco's time zone, whatever the
// device time zone, because games and bookings happen locally.

/** Morocco has kept UTC all year since this moment (tzdb 2026c). */
const PERMANENT_UTC = Date.parse('2026-09-20T01:00:00Z');

/**
 * Morocco's time zone at an instant. Phones and browsers with older time zone data still add an hour
 * after the change of 2026, which would send players to a game an hour late, so from then on this
 * does not ask them. If Morocco changes its clocks again, change this too.
 */
export function moroccoZone(iso: string | Date): string {
  return new Date(iso).getTime() >= PERMANENT_UTC ? 'UTC' : 'Africa/Casablanca';
}

const intlLocale: Record<string, string> = { fr: 'fr-MA', en: 'en-GB', ar: 'ar-MA', es: 'es-ES' };

/** The Intl locale for an app locale, e.g. `ar` → `ar-MA`; French for anything unknown. */
export function intl(locale: string): string {
  return intlLocale[locale] ?? 'fr-MA';
}

/** Formats an amount in cents as dirhams, without decimals for whole amounts. */
export function money(cents: number | null | undefined, locale: string): string {
  const n = (cents ?? 0) / 100;
  return new Intl.NumberFormat(intl(locale), {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

function fmt(iso: string | Date, locale: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(intl(locale), { timeZone: moroccoZone(iso), ...opts }).format(
    new Date(iso),
  );
}

/** Short weekday, day, month and time, e.g. "ven. 18 déc., 20:00". */
export const dateTime = (iso: string | Date, locale: string) =>
  fmt(iso, locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Full weekday, day and month, e.g. "vendredi 18 décembre". */
export const longDate = (iso: string | Date, locale: string) =>
  fmt(iso, locale, { weekday: 'long', day: 'numeric', month: 'long' });

/** Full weekday, e.g. "vendredi". For places that already show the day of the month. */
export const weekdayOf = (iso: string | Date, locale: string) =>
  fmt(iso, locale, { weekday: 'long' });

/** Day, short month and year, e.g. "18 déc. 2026". */
export const shortDate = (iso: string | Date, locale: string) =>
  fmt(iso, locale, { day: 'numeric', month: 'short', year: 'numeric' });

/** 24-hour time, e.g. "20:00". */
export const time = (iso: string | Date, locale: string) =>
  fmt(iso, locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** YYYY-MM-DD of an instant in Casablanca. */
export function localDate(iso: string | Date = new Date()): string {
  // From the parts: how "en-CA" orders a whole date changes from one phone or browser to the next.
  return localInput(iso).slice(0, 10);
}

/** "YYYY-MM-DDTHH:MM" of an instant in Casablanca, for datetime-local inputs. */
export function localInput(iso: string | Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: moroccoZone(iso),
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(iso));
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}`;
}

/** Converts a Casablanca wall-clock "YYYY-MM-DDTHH:MM" into an ISO instant. */
export function casablancaToUtc(local: string): string {
  // Find the offset Casablanca had at that wall-clock time (handles Ramadan DST changes).
  const guess = new Date(`${local}:00Z`);
  const asLocal = Date.parse(`${localInput(guess)}:00Z`);
  const offset = asLocal - guess.getTime();
  return new Date(guess.getTime() - offset).toISOString();
}

/** Adds days to a YYYY-MM-DD civil date. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Name of a weekday numbered from 0 (Sunday) to 6. */
export function weekdayName(
  weekday: number,
  locale: string,
  style: 'long' | 'short' = 'long',
): string {
  // 2023-01-01 was a Sunday (weekday 0).
  return new Intl.DateTimeFormat(intl(locale), { weekday: style, timeZone: 'UTC' }).format(
    new Date(Date.UTC(2023, 0, 1 + weekday, 12)),
  );
}

/** Formats a distance in kilometres, with one decimal at most; empty when unknown. */
export function km(value: number | null | undefined, locale: string): string {
  if (value == null) return '';
  return new Intl.NumberFormat(intl(locale), {
    style: 'unit',
    unit: 'kilometer',
    maximumFractionDigits: 1,
  }).format(value);
}

/** Up to two initials from a name, for avatars. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

// Deep colours that sit well beside the brand green; white initials on each of them pass WCAG AA.
const avatarColours = [
  '#0f7648',
  '#0e7490',
  '#4338ca',
  '#be123c',
  '#b45309',
  '#115e59',
  '#6d28d9',
  '#334155',
];

/** The colour behind a player's initials: always the same one for the same name. */
export function avatarColour(name: string): string {
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7);
  return avatarColours[hash % avatarColours.length]!;
}

/**
 * The city's name in the reader's language. Spanish uses the French name, the
 * one on signs in Morocco (Tanger, Tétouan), as cities have no Spanish name yet.
 */
export function cityName(
  c: { name: string; nameFr: string; nameAr: string },
  locale: string,
): string {
  return locale === 'ar' ? c.nameAr : locale === 'fr' || locale === 'es' ? c.nameFr : c.name;
}
