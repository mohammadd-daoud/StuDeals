import type { ISODateString, Maybe, Nullable } from '@/types/common';

/** Formatting helpers for dates, currency-like values, and text. */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Format an ISO timestamp as a short, locale-aware date, e.g. "16 Jun 2026". */
export function formatDate(value: Nullable<ISODateString | Date>): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/** Human relative time such as "in 3 days", "2 hours ago", "just now". */
export function formatRelative(
  value: Nullable<ISODateString | Date>,
  now: Date = new Date(),
): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = date.getTime() - now.getTime();
  const absMs = Math.abs(diffMs);
  const future = diffMs > 0;

  const minute = 60 * 1000;
  const hour = 60 * minute;

  if (absMs < minute) return 'just now';

  const n = (unit: number) => Math.round(Math.abs(diffMs) / unit);

  if (absMs < hour) {
    const m = n(minute);
    return future ? `in ${m} min` : `${m} min ago`;
  }
  if (absMs < DAY_MS) {
    const h = n(hour);
    return future ? `in ${h}h` : `${h}h ago`;
  }
  if (absMs < 30 * DAY_MS) {
    const d = n(DAY_MS);
    return future ? `in ${d} days` : `${d} days ago`;
  }
  return formatDate(date);
}

/** True when the timestamp is strictly in the past. */
export function isPast(value: Nullable<ISODateString | Date>, now: Date = new Date()): boolean {
  if (!value) return false;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() < now.getTime();
}

/** "Expires in 5 days" / "Expired" copy for offers and redemptions. */
export function formatExpiry(
  value: Nullable<ISODateString | Date>,
  now: Date = new Date(),
): string {
  if (!value) return 'No expiry';
  if (isPast(value, now)) return 'Expired';
  return `Expires ${formatRelative(value, now)}`;
}

/** UTC milliseconds for 00:00 on the last Sunday of a month (0-indexed). */
function lastSundayUtc(year: number, month: number): number {
  const lastDay = new Date(Date.UTC(year, month + 1, 0));
  return Date.UTC(year, month, lastDay.getUTCDate() - lastDay.getUTCDay());
}

/**
 * Current hour (0–23) in Beirut.
 *
 * Derived from the UTC offset rather than `Intl` with a `timeZone`: Hermes in
 * Expo Go has patchy Intl support (this app already had to drop
 * `Intl.RelativeTimeFormat` for that reason), so this stays dependency-free.
 *
 * Lebanon runs EET (UTC+2), switching to EEST (UTC+3) from the last Sunday of
 * March to the last Sunday of October.
 */
export function beirutHour(now: Date = new Date()): number {
  const year = now.getUTCFullYear();
  const t = now.getTime();
  const dst = t >= lastSundayUtc(year, 2) && t < lastSundayUtc(year, 9);
  return (now.getUTCHours() + (dst ? 3 : 2)) % 24;
}

/** Time-of-day greeting for Beirut, e.g. "Good morning". */
export function greeting(now: Date = new Date()): string {
  const hour = beirutHour(now);
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Truncate text to `max` characters, appending an ellipsis when cut. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Build display initials from a name, e.g. "Mohamed Daoud" -> "MD". */
export function initials(name: Maybe<string>): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}
