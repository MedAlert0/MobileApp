// The schedule API speaks in UTC dates (YYYY-MM-DD) and UTC times (HH:mm).
// The calendar groups by the device's local day.

const DAY_MS = 24 * 60 * 60 * 1000;

export function utcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addUtcDays(dateString: string, days: number): string {
  const date = new Date(dateString + 'T00:00:00Z');
  return utcDateString(new Date(date.getTime() + days * DAY_MS));
}

export function utcMidnight(dateString: string): Date {
  return new Date(dateString + 'T00:00:00Z');
}

export function utcDateTime(dateString: string, time: string): Date {
  return new Date(`${dateString}T${time}:00Z`);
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
