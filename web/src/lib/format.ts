// Formatting helpers. Every date is shown in Morocco's time zone, whatever the
// device time zone, because games and bookings happen locally.

export const TIMEZONE = 'Africa/Casablanca';

const intlLocale: Record<string, string> = { fr: 'fr-MA', en: 'en-GB', ar: 'ar-MA' };

export function intl(locale: string): string {
  return intlLocale[locale] ?? 'fr-MA';
}

export function money(cents: number | null | undefined, locale: string): string {
  const n = (cents ?? 0) / 100;
  return new Intl.NumberFormat(intl(locale), {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

function fmt(iso: string | Date, locale: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(intl(locale), { timeZone: TIMEZONE, ...opts }).format(
    new Date(iso),
  );
}

export const dateTime = (iso: string | Date, locale: string) =>
  fmt(iso, locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const longDate = (iso: string | Date, locale: string) =>
  fmt(iso, locale, { weekday: 'long', day: 'numeric', month: 'long' });

export const shortDate = (iso: string | Date, locale: string) =>
  fmt(iso, locale, { day: 'numeric', month: 'short', year: 'numeric' });

export const time = (iso: string | Date, locale: string) =>
  fmt(iso, locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** YYYY-MM-DD of an instant in Casablanca. */
export function localDate(iso: string | Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(new Date(iso));
}

/** "YYYY-MM-DDTHH:MM" of an instant in Casablanca, for datetime-local inputs. */
export function localInput(iso: string | Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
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

/** Adds days to a YYYY-MM-DD civil date. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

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

export function km(value: number | null | undefined, locale: string): string {
  if (value == null) return '';
  return new Intl.NumberFormat(intl(locale), {
    style: 'unit',
    unit: 'kilometer',
    maximumFractionDigits: 1,
  }).format(value);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

/** The city's name in the reader's language. */
export function cityName(
  c: { name: string; nameFr: string; nameAr: string },
  locale: string,
): string {
  return locale === 'ar' ? c.nameAr : locale === 'fr' ? c.nameFr : c.name;
}
