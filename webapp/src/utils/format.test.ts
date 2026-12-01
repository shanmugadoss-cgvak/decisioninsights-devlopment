import { describe, expect, it } from 'vitest';
import {
  agencyDate,
  dueDay,
  formatConfidence,
  formatDate,
  formatLongDate,
  formatMoney,
  formatShortDate,
  formatTime,
  initialsOf,
  maskSsn,
} from './format';

const NY = 'America/New_York';

describe('display formats (docs/07 §8)', () => {
  it('formats dates and times in the agency time zone', () => {
    // 02:30 UTC on 9 Sep is still 8 Sep, 10:30 PM in New York.
    const instant = '2026-09-09T02:30:00Z';
    expect(formatDate(instant, NY)).toBe('09/08/2026');
    expect(formatTime(instant, NY)).toBe('10:30 PM');
    expect(formatShortDate(instant, NY)).toBe('Sep 8');
    expect(formatLongDate(instant, NY)).toBe('Sep 8, 2026');
    expect(agencyDate(instant, NY)).toBe('2026-09-08');
  });

  it('says Today and Tomorrow by the New York calendar, across midnight', () => {
    const lateEvening = new Date('2026-09-04T03:30:00Z'); // 11:30 PM on 3 Sep in New York
    expect(dueDay('2026-09-04T03:59:00Z', lateEvening, NY)).toBe('today');
    expect(dueDay('2026-09-04T04:00:00Z', lateEvening, NY)).toBe('tomorrow');
    expect(dueDay('2026-09-06T16:00:00Z', lateEvening, NY)).toBe('other');
    expect(dueDay('2026-09-02T16:00:00Z', lateEvening, NY)).toBe('other');
  });

  it('shows whole percent or "--", money, the masked SSN and initials', () => {
    expect(formatConfidence(91.6)).toBe('92%');
    expect(formatConfidence(null)).toBe('--');
    expect(formatMoney(486)).toBe('$486.00');
    expect(maskSsn('4821')).toBe('XXX-XX-4821');
    expect(initialsOf('Paul  Nader')).toBe('PN');
  });
});
