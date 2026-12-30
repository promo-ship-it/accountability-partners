/**
 * Timezone helpers (no dependencies). Used so "today" means the CUSTOMER'S
 * local day, not the server's UTC day.
 */

function parts(tz: string, date: Date): Record<string, number> {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const out: Record<string, number> = {};
  for (const p of fmt.formatToParts(date)) {
    if (p.type !== 'literal') out[p.type] = Number(p.value);
  }
  return out;
}

/** Offset of `tz` from UTC at `date`, in ms (e.g. America/New_York in winter = -5h). */
export function tzOffsetMs(tz: string, date: Date): number {
  const m = parts(tz, date);
  const asUtc = Date.UTC(m.year, m.month - 1, m.day, m.hour, m.minute, m.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

function safeTz(tz: string | null | undefined): string {
  if (!tz) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
}

/** UTC instants for the start and end of the local calendar day containing `now` in `tz`. */
export function localDayBounds(tzInput: string | null | undefined, now: Date): { start: Date; end: Date } {
  const tz = safeTz(tzInput);
  const m = parts(tz, now);
  const midnightUtc = (y: number, mo: number, d: number) => {
    let t = Date.UTC(y, mo - 1, d, 0, 0, 0);
    // Two passes handle DST transitions around midnight.
    t = Date.UTC(y, mo - 1, d, 0, 0, 0) - tzOffsetMs(tz, new Date(t));
    t = Date.UTC(y, mo - 1, d, 0, 0, 0) - tzOffsetMs(tz, new Date(t));
    return t;
  };
  const start = midnightUtc(m.year, m.month, m.day);
  const next = new Date(Date.UTC(m.year, m.month - 1, m.day + 1));
  const end = midnightUtc(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate()) - 1;
  return { start: new Date(start), end: new Date(end) };
}
