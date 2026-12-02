// The schedule API speaks in local wall-clock dates (YYYY-MM-DD) and times
// (HH:mm), exactly as the user entered them. Only status_updated_at is UTC.

const DAY_MS = 24 * 60 * 60 * 1000;

// Pure calendar arithmetic on a YYYY-MM-DD string (done in UTC so DST can't
// shift the result).
export function addDays(dateString: string, days: number): string {
  const date = new Date(dateString + 'T00:00:00Z');
  return new Date(date.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function localMidnight(dateString: string): Date {
  const [y, m, d] = dateString.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function localDateTime(dateString: string, time: string): Date {
  const [y, m, d] = dateString.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Uses setDate so DST days (23h / 25h) are handled correctly.
export function addLocalDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function localDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatLocalTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
