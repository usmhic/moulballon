/**
 * Kick-off times are Moroccan times, whatever the phone's time zone. The date pickers only know the
 * phone's own, so they get a date that reads the same on the phone's clock.
 */

/** "2026-12-18T20:00" as a date that shows 18 December, 20:00 on this phone. */
export function toPicker(local: string): Date {
  const [date = '', time = '00:00'] = local.split('T');
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

const two = (n: number) => String(n).padStart(2, '0');

/** What the picker shows, as "2026-12-18T20:00". */
export function fromPicker(picked: Date): string {
  const date = [picked.getFullYear(), two(picked.getMonth() + 1), two(picked.getDate())].join('-');
  return `${date}T${two(picked.getHours())}:${two(picked.getMinutes())}`;
}

/** Puts the date of one and the time of the other together. */
export function withDate(local: string, date: string): string {
  return `${date.slice(0, 10)}T${local.slice(11)}`;
}
