import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getJson } from '../api/client';
import {
  addLocalDays,
  addUtcDays,
  localDayKey,
  startOfLocalDay,
  utcDateString,
  utcDateTime,
  utcMidnight,
} from './dates';
import { logOut } from './logout';
import { CalendarDose, Medication, ScheduleDay } from './types';

// How many days are fetched around today on open, and per extra chunk.
const INITIAL_PAST_DAYS = 2;
const INITIAL_FUTURE_DAYS = 7;
const CHUNK_DAYS = 7;

export type CalendarRow =
  | { kind: 'dose'; key: string; dayKey: string; day: Date; dose: CalendarDose }
  | { kind: 'empty'; key: string; dayKey: string; day: Date };

type Range = { from: string; to: string }; // inclusive UTC dates

class LoggedOutError extends Error {}

async function fetchDoses(from: string, to: string): Promise<CalendarDose[]> {
  const { status, data } = await getJson(`/api/schedule?from=${from}&to=${to}`);
  if (status === 401) {
    await logOut();
    throw new LoggedOutError();
  }
  if (status !== 200) {
    throw new Error('Could not load your schedule. Please try again later.');
  }
  const days: ScheduleDay[] = data?.days ?? [];
  return days.flatMap((day) =>
    day.doses.map((dose) => ({ ...dose, at: utcDateTime(day.date, dose.time) })),
  );
}

// Past stops at the earliest medication start; future stops at the latest end,
// but only if every medication has an end date.
function getBounds(medications: Medication[]) {
  const starts = medications.map((m) => m.startDate.slice(0, 10)).sort();
  const ends = medications.map((m) => m.endDate?.slice(0, 10) ?? null);
  const allEnd = ends.length > 0 && ends.every((e) => e !== null);
  return {
    minFrom: starts[0] ?? null,
    maxTo: allEnd ? (ends as string[]).sort()[ends.length - 1] : null,
  };
}

// Builds one row per dose, plus one 'empty' row for days without doses.
// Only local days fully covered by the fetched UTC range are included, so a
// day never shows up half-loaded.
function buildRows(
  doses: Map<number, CalendarDose>,
  range: Range,
  hasMorePast: boolean,
  hasMoreFuture: boolean,
): CalendarRow[] {
  const coveredStart = utcMidnight(range.from);
  const coveredEnd = utcMidnight(addUtcDays(range.to, 1));

  const byDay = new Map<string, CalendarDose[]>();
  for (const dose of doses.values()) {
    const key = localDayKey(dose.at);
    const list = byDay.get(key);
    if (list) list.push(dose);
    else byDay.set(key, [dose]);
  }

  let day = startOfLocalDay(coveredStart);
  if (hasMorePast && day < coveredStart) day = addLocalDays(day, 1);

  const rows: CalendarRow[] = [];
  while (hasMoreFuture ? addLocalDays(day, 1) <= coveredEnd : day < coveredEnd) {
    const dayKey = localDayKey(day);
    const dayDoses = byDay.get(dayKey);
    if (dayDoses && dayDoses.length > 0) {
      dayDoses.sort((a, b) => a.at.getTime() - b.at.getTime());
      for (const dose of dayDoses) {
        rows.push({ kind: 'dose', key: `dose-${dose.eventId}`, dayKey, day, dose });
      }
    } else {
      rows.push({ kind: 'empty', key: `empty-${dayKey}`, dayKey, day });
    }
    day = addLocalDays(day, 1);
  }
  return rows;
}

// The row the list opens on: the latest non-upcoming dose today that is at or
// before now; otherwise the next dose after now; otherwise today's row.
function findAnchorKey(rows: CalendarRow[]): string | null {
  const now = new Date();
  const todayKey = localDayKey(now);

  let current: CalendarRow | undefined;
  for (const row of rows) {
    if (
      row.kind === 'dose' &&
      row.dayKey === todayKey &&
      row.dose.status !== 'upcoming' &&
      row.dose.at <= now
    ) {
      current = row;
    }
  }
  if (current) return current.key;

  const next = rows.find((r) => r.kind === 'dose' && r.dose.at > now);
  if (next) return next.key;

  const today = rows.find((r) => r.dayKey === todayKey);
  return (today ?? rows[rows.length - 1])?.key ?? null;
}

export function useSchedule(medications: Medication[], medicationsLoaded: boolean) {
  const [doses, setDoses] = useState<Map<number, CalendarDose>>(new Map());
  const [range, setRange] = useState<Range | null>(null);
  const [anchorKey, setAnchorKey] = useState<string | null>(null);
  const [pastRevealed, setPastRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingPast, setLoadingPast] = useState(false);
  const [loadingFuture, setLoadingFuture] = useState(false);
  const [error, setError] = useState('');

  // Refs mirror state so the scroll callbacks never act on stale values or
  // start two fetches for the same edge.
  const rangeRef = useRef<Range | null>(null);
  const busyPast = useRef(false);
  const busyFuture = useRef(false);

  const { minFrom, maxTo } = useMemo(() => getBounds(medications), [medications]);

  const hasMorePast = range !== null && minFrom !== null && range.from > minFrom;
  const hasMoreFuture = range !== null && (maxTo === null || range.to < maxTo);

  const mergeDoses = useCallback((incoming: CalendarDose[]) => {
    setDoses((prev) => {
      const next = new Map(prev);
      for (const dose of incoming) next.set(dose.eventId, dose);
      return next;
    });
  }, []);

  const handleError = useCallback((e: unknown) => {
    if (e instanceof LoggedOutError) return;
    setError(
      e instanceof Error && e.message.startsWith('Could not load')
        ? e.message
        : 'Could not reach the server. Check your internet and try again.',
    );
  }, []);

  // Initial window around today.
  useEffect(() => {
    if (!medicationsLoaded) return;
    let cancelled = false;

    const today = utcDateString(new Date());
    let from = addUtcDays(today, -INITIAL_PAST_DAYS);
    if (minFrom && minFrom > from) from = minFrom > today ? today : minFrom;
    let to = addUtcDays(today, INITIAL_FUTURE_DAYS);
    if (maxTo && maxTo < to) to = maxTo < today ? today : maxTo;

    (async () => {
      setError('');
      try {
        const fetched = await fetchDoses(from, to);
        if (cancelled) return;
        const map = new Map(fetched.map((d) => [d.eventId, d]));
        const initialRange = { from, to };
        const rows = buildRows(
          map,
          initialRange,
          minFrom !== null && from > minFrom,
          maxTo === null || to < maxTo,
        );
        rangeRef.current = initialRange;
        setDoses(map);
        setRange(initialRange);
        setAnchorKey(findAnchorKey(rows));
        setPastRevealed(false);
      } catch (e) {
        if (!cancelled) handleError(e);
      }
      if (!cancelled) setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [medicationsLoaded, minFrom, maxTo, handleError]);

  const allRows = useMemo(
    () => (range ? buildRows(doses, range, hasMorePast, hasMoreFuture) : []),
    [doses, range, hasMorePast, hasMoreFuture],
  );

  // Until the user nears the top, rows before the anchor are held back so the
  // anchor is the first item. They are revealed on the first onStartReached.
  const rows = useMemo(() => {
    if (pastRevealed || !anchorKey) return allRows;
    const index = allRows.findIndex((r) => r.key === anchorKey);
    return index > 0 ? allRows.slice(index) : allRows;
  }, [allRows, anchorKey, pastRevealed]);

  const loadPast = useCallback(async () => {
    const current = rangeRef.current;
    if (!current || busyPast.current) return;
    if (!pastRevealed) {
      setPastRevealed(true);
      return;
    }
    if (minFrom === null || current.from <= minFrom) return;

    let from = addUtcDays(current.from, -CHUNK_DAYS);
    if (from < minFrom) from = minFrom;
    const to = addUtcDays(current.from, -1);

    busyPast.current = true;
    setLoadingPast(true);
    try {
      const fetched = await fetchDoses(from, to);
      mergeDoses(fetched);
      const next = { ...rangeRef.current!, from };
      rangeRef.current = next;
      setRange(next);
    } catch (e) {
      handleError(e);
    }
    busyPast.current = false;
    setLoadingPast(false);
  }, [pastRevealed, minFrom, mergeDoses, handleError]);

  const loadFuture = useCallback(async () => {
    const current = rangeRef.current;
    if (!current || busyFuture.current) return;
    if (maxTo !== null && current.to >= maxTo) return;

    const from = addUtcDays(current.to, 1);
    let to = addUtcDays(current.to, CHUNK_DAYS);
    if (maxTo !== null && to > maxTo) to = maxTo;

    busyFuture.current = true;
    setLoadingFuture(true);
    try {
      const fetched = await fetchDoses(from, to);
      mergeDoses(fetched);
      const next = { ...rangeRef.current!, to };
      rangeRef.current = next;
      setRange(next);
    } catch (e) {
      handleError(e);
    }
    busyFuture.current = false;
    setLoadingFuture(false);
  }, [maxTo, mergeDoses, handleError]);

  return { rows, loading, loadingPast, loadingFuture, error, loadPast, loadFuture };
}
