/**
 * Display formats (docs/07 §8). Every date and time is shown in the agency time zone
 * (config.agencyTimeZone, America/New_York by default), never the browser's own zone.
 */
import { TZDate } from '@date-fns/tz';
import { differenceInCalendarDays, format } from 'date-fns';
import { config } from '@/config';

function zoned(value: string | Date, timeZone: string): TZDate {
  return new TZDate(typeof value === 'string' ? new Date(value) : value, timeZone);
}

/** The calendar date (YYYY-MM-DD) of an instant in the agency time zone. */
export function agencyDate(value: string | Date, timeZone = config.agencyTimeZone): string {
  return format(zoned(value, timeZone), 'yyyy-MM-dd');
}

/** Calendar days between two instants, counted in the agency time zone. */
export function agencyDayDifference(
  later: string | Date,
  earlier: string | Date,
  timeZone = config.agencyTimeZone,
): number {
  return differenceInCalendarDays(zoned(later, timeZone), zoned(earlier, timeZone));
}

/** 08/08/2026 */
export function formatDate(value: string | Date, timeZone = config.agencyTimeZone): string {
  return format(zoned(value, timeZone), 'MM/dd/yyyy');
}

/** 10:15 AM */
export function formatTime(value: string | Date, timeZone = config.agencyTimeZone): string {
  return format(zoned(value, timeZone), 'h:mm a');
}

/** 10/27/2026, 03:15 PM (docs/07 §8 "Date + time"). */
export function formatDateTime(value: string | Date, timeZone = config.agencyTimeZone): string {
  return format(zoned(value, timeZone), 'MM/dd/yyyy, hh:mm a');
}

/** 08/09/2026 10:15 AM — conversation timestamps (prototype claim-file-process-new.html). */
export function formatTimestamp(value: string | Date, timeZone = config.agencyTimeZone): string {
  return format(zoned(value, timeZone), 'MM/dd/yyyy hh:mm a');
}

/** "1.8 MB" / "640 KB" (docs/07 §8). */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace(/.0$/, '')} MB`;
  return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

/** Aug 8, 2026 — the prototype's form for the benefit week (adjudicator-dashboard.html). */
export function formatLongDate(value: string | Date, timeZone = config.agencyTimeZone): string {
  return format(zoned(value, timeZone), 'MMM d, yyyy');
}

/** Aug 28 */
export function formatShortDate(value: string | Date, timeZone = config.agencyTimeZone): string {
  return format(zoned(value, timeZone), 'MMM d');
}

export type DueDay = 'today' | 'tomorrow' | 'other';

/** Whether an instant falls today, tomorrow or on another day, in the agency time zone. */
export function dueDay(value: string | Date, now: Date, timeZone = config.agencyTimeZone): DueDay {
  const days = agencyDayDifference(value, now, timeZone);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return 'other';
}

/** Whole percent, or "--" when there is no score (never "0%"; docs/07 §4). */
export function formatConfidence(value: number | null): string {
  return value === null ? '--' : `${String(Math.round(value))}%`;
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** $486.00 */
export function formatMoney(amount: number): string {
  return usd.format(amount);
}

/** XXX-XX-4821 — only the last four digits ever reach the browser. */
export function maskSsn(last4: string): string {
  return `XXX-XX-${last4}`;
}

/** "SJ" from "Sarah Johnson" (used where the API sends no initials). */
export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}
