import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getJson } from '../api/client';
import {
  addLocalDays,
  addDays,
  localDateTime,
  localDayKey,
  localMidnight,
  startOfLocalDay,
} from './dates';
import { logOut } from './logout';
import { CalendarDose, Medication, ScheduleDay } from './types';

// How many days are fetched around today on open, and per extra chunk.
const INITIAL_PAST_DAYS = 2;
const INITIAL_FUTURE_DAYS = 7;
const CHUNK_DAYS = 7;
// Past loading stops after this many empty chunks in a row that lie before the
// earliest medication start. History can predate that start (deleted or
// re-created medications), so the start date alone is not a hard limit.
const EMPTY_PAST_CHUNKS_TO_STOP = 4;

export type CalendarRow =
  | { kind: 'dose'; key: string; dayKey: string; day: Date; dose: CalendarDose }
  | { kind: 'empty'; key: string; dayKey: string; day: Date };

type Range = { from: string; to: string }; // inclusive local dates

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
    day.doses.map((dose) => ({ ...dose, at: localDateTime(day.date, dose.time) })),
  );
}

// minFrom: earliest medication start (a hint for when past loading may stop).
// maxTo: latest end, but only if every medication has an end date.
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
// API dates are local days, so every day in the fetched range is complete.
function buildRows(
  doses: Map<number, CalendarDose>,
  range: Range,
  hasMorePast: boolean,
  hasMoreFuture: boolean,
): CalendarRow[] {
  const coveredStart = localMidnight(range.from);
  const coveredEnd = localMidnight(addDays(range.to, 1));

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
function findAnchorKey(rows: CalendarRow[], now: Date = new Date()): string | null {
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
  // The current time, updated at the start of every minute so the "now"
  // line and the "now" row stay in step with the clock.
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const msToNextMinute = 60_000 - (Date.now() % 60_000);
    const timeout = setTimeout(() => {
      setNow(new Date());
      interval = setInterval(() => setNow(new Date()), 60_000);
    }, msToNextMinute);
    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, []);

  // Refs mirror state so the scroll callbacks never act on stale values or
  // start two fetches for the same edge.
  const rangeRef = useRef<Range | null>(null);
  const busyPast = useRef(false);
  const busyFuture = useRef(false);
  const emptyPastStreak = useRef(0);
  const [pastExhausted, setPastExhausted] = useState(false);

  const { minFrom, maxTo } = useMemo(() => getBounds(medications), [medications]);

  const hasMorePast = range !== null && !pastExhausted;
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

    const today = localDayKey(new Date());
    const from = addDays(today, -INITIAL_PAST_DAYS);
    let to = addDays(today, INITIAL_FUTURE_DAYS);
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
          true,
          maxTo === null || to < maxTo,
        );
        rangeRef.current = initialRange;
        setDoses(map);
        setRange(initialRange);
        setAnchorKey(findAnchorKey(rows));
        setPastRevealed(false);
        setPastExhausted(false);
        emptyPastStreak.current = 0;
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

  // The row that represents the current time, using the same rule as the
  // row the list opens on. Used by the "jump back to now" button.
  const nowKey = useMemo(
    () => findAnchorKey(allRows, now),
    [allRows, now],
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
    if (pastExhausted) return;

    const from = addDays(current.from, -CHUNK_DAYS);
    const to = addDays(current.from, -1);

    busyPast.current = true;
    setLoadingPast(true);
    try {
      const fetched = await fetchDoses(from, to);
      mergeDoses(fetched);
      const beforeAllStarts = minFrom === null || to < minFrom;
      emptyPastStreak.current =
        fetched.length === 0 && beforeAllStarts ? emptyPastStreak.current + 1 : 0;
      if (emptyPastStreak.current >= EMPTY_PAST_CHUNKS_TO_STOP) setPastExhausted(true);
      const next = { ...rangeRef.current!, from };
      rangeRef.current = next;
      setRange(next);
    } catch (e) {
      handleError(e);
    }
    busyPast.current = false;
    setLoadingPast(false);
  }, [pastRevealed, pastExhausted, minFrom, mergeDoses, handleError]);

  const loadFuture = useCallback(async () => {
    const current = rangeRef.current;
    if (!current || busyFuture.current) return;
    if (maxTo !== null && current.to >= maxTo) return;

    const from = addDays(current.to, 1);
    let to = addDays(current.to, CHUNK_DAYS);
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

  return { rows, nowKey, now, loading, loadingPast, loadingFuture, error, loadPast, loadFuture };
}
