import { describe, it, expect } from 'vitest';
import { localDayBounds } from './tz';

describe('localDayBounds', () => {
  it('uses the customer local day, not UTC (regression: commitments vanished from Today)', () => {
    // 9:33pm Eastern on Dec 29 is already Dec 30 in UTC.
    const now = new Date('2026-12-30T02:33:00Z');
    const { start, end } = localDayBounds('America/New_York', now);
    expect(start.toISOString()).toBe('2026-12-29T05:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-30T04:59:59.999Z');
    // A 6pm Eastern commitment that day falls inside "today".
    const sixPm = new Date('2026-12-29T23:00:00Z');
    expect(sixPm >= start && sixPm <= end).toBe(true);
  });

  it('handles UTC and invalid zones', () => {
    const now = new Date('2026-12-30T02:33:00Z');
    expect(localDayBounds('UTC', now).start.toISOString()).toBe('2026-12-30T00:00:00.000Z');
    expect(localDayBounds('Not/AZone', now).start.toISOString()).toBe('2026-12-30T00:00:00.000Z');
    expect(localDayBounds(null, now).start.toISOString()).toBe('2026-12-30T00:00:00.000Z');
  });

  it('handles a DST day (23-hour day in spring)', () => {
    const { start, end } = localDayBounds('America/Chicago', new Date('2027-03-14T18:00:00Z'));
    expect(start.toISOString()).toBe('2027-03-14T06:00:00.000Z');
    expect(end.toISOString()).toBe('2027-03-15T04:59:59.999Z');
  });
});
