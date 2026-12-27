// Helpers to read typed values out of submitted forms.
import { casablancaToUtc } from '../format.js';

/** A trimmed text field, or an empty string when it is missing. */
export function str(fd: FormData, name: string): string {
  const v = fd.get(name);
  return typeof v === 'string' ? v.trim() : '';
}

/** A trimmed text field, or undefined when it is empty. */
export function optStr(fd: FormData, name: string): string | undefined {
  const v = str(fd, name);
  return v === '' ? undefined : v;
}

/** A whole number, rounded, or undefined when empty or not a number. */
export function int(fd: FormData, name: string): number | undefined {
  const v = str(fd, name);
  if (v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : undefined;
}

/** A number, or undefined when empty or not a number. */
export function num(fd: FormData, name: string): number | undefined {
  const v = str(fd, name);
  if (v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** Reads a money amount typed in dirhams ("150" or "150,50") as cents. */
export function cents(fd: FormData, name: string): number | undefined {
  const v = str(fd, name).replace(',', '.');
  if (v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) : undefined;
}

/** A checkbox: true for "on", "true" or "1". */
export function bool(fd: FormData, name: string): boolean {
  const v = fd.get(name);
  return v === 'on' || v === 'true' || v === '1';
}

/** Every non-empty value of a repeated field, e.g. a group of checkboxes. */
export function all(fd: FormData, name: string): string[] {
  return fd.getAll(name).filter((v): v is string => typeof v === 'string' && v !== '');
}

/** Converts a local "YYYY-MM-DDTHH:MM" (Africa/Casablanca) into an ISO instant. */
export function localDateTime(fd: FormData, name: string): string | undefined {
  const v = str(fd, name);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return undefined;
  return casablancaToUtc(v);
}

/** Only allow same-site relative redirects. */
export function safeNext(next: string | null | undefined, fallback = '/'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\'))
    return fallback;
  return next;
}
