import { useCallback, useEffect, useState } from 'react';
import { getJson } from '../api/client';
import { formatLocalTime, localDayKey, startOfLocalDay, utcDateString, utcDateTime } from './dates';
import { ScheduleDay } from './types';

// A dose from today that the server marked as 'missed'
export type MissedDose = {
  eventId: number;
  time: string; // "08:00", phone's own time
  names: string; // "Metformin · Vitamin D"
};

// Asks the server for today's schedule and finds the first missed dose.
// The home screen's other cards are worked out from the medications list,
// but only the server knows whether a dose was taken or missed.
export function useMissedDose() {
  const [missedDoses, setMissedDoses] = useState<MissedDose[]>([]);
  const [handledIds, setHandledIds] = useState<number[]>([]);

  const reload = useCallback(async () => {
    const now = new Date();
    // Today on the phone can cover two UTC dates, so ask for both
    const from = utcDateString(startOfLocalDay(now));
    const to = utcDateString(now);

    try {
      const { status, data } = await getJson(`/api/schedule?from=${from}&to=${to}`);
      if (status !== 200) return; // keep showing what we had

      const days: ScheduleDay[] = data?.days ?? [];
      const todayKey = localDayKey(now);
      const result: MissedDose[] = [];

      for (const day of days) {
        for (const dose of day.doses) {
          const at = utcDateTime(day.date, dose.time);
          if (dose.status !== 'missed' || localDayKey(at) !== todayKey) continue;
          result.push({
            eventId: dose.eventId,
            time: formatLocalTime(at),
            names: dose.pills.map((pill) => pill.name).join(' · '),
          });
        }
      }

      result.sort((a, b) => a.time.localeCompare(b.time));
      setMissedDoses(result);
    } catch {
      // No internet: just don't show the missed card
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Hides the card until the app is closed (the server doesn't know about it)
  const markHandled = useCallback((eventId: number) => {
    setHandledIds((prev) => [...prev, eventId]);
  }, []);

  const missedDose = missedDoses.find((dose) => !handledIds.includes(dose.eventId)) ?? null;

  // All of today's missed doses, also the handled ones (for the Today list)
  return { missedDose, missedToday: missedDoses, markHandled, reload };
}
