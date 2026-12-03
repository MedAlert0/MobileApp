import { useCallback, useEffect, useState } from 'react';
import { getJson } from '../api/client';
import { formatLocalTime, localDateTime, localDayKey } from './dates';
import { DoseStatus, ScheduleDay } from './types';

// One dose from today, exactly as the server sees it.
// status: 'upcoming' = later today
//         'pending'  = due now, the pill box alarm is ringing
//         'started'  = they pressed the button on the box, but aren't done yet
//         'taken'    = done
//         'missed'   = not taken in time
export type TodayDose = {
  eventId: number;
  time: string; // "08:00", phone's own time
  names: string; // "Metformin · Vitamin D"
  pills: { name: string; compartment: number }[]; // to check the medicine still exists
  status: DoseStatus;
};

const REFRESH_SECONDS = 30; // pending/started change fast, so check often

// Asks the server for today's schedule. The Home screen builds everything
// about today from this one list, so the cards and the "Today" list always agree.
export function useMissedDose() {
  const [todayDoses, setTodayDoses] = useState<TodayDose[]>([]);
  const [handledIds, setHandledIds] = useState<number[]>([]);

  const reload = useCallback(async () => {
    // The server uses the same local dates and times as the phone
    const today = localDayKey(new Date()); // "2026-12-03"

    try {
      const { status, data } = await getJson(`/api/schedule?from=${today}&to=${today}`);
      if (status !== 200) return; // keep showing what we had

      const days: ScheduleDay[] = data?.days ?? [];
      const result: TodayDose[] = [];

      for (const day of days) {
        if (day.date !== today) continue;
        for (const dose of day.doses) {
          result.push({
            eventId: dose.eventId,
            time: formatLocalTime(localDateTime(day.date, dose.time)),
            names: dose.pills.map((pill) => pill.name).join(' · '),
            pills: dose.pills.map((pill) => ({ name: pill.name, compartment: pill.compartment })),
            status: dose.status,
          });
        }
      }

      result.sort((a, b) => a.time.localeCompare(b.time)); // early to late
      setTodayDoses(result);
    } catch {
      // No internet: keep showing what we had
    }
  }, []);

  // Load now, and then again every REFRESH_SECONDS
  useEffect(() => {
    reload();
    const timer = setInterval(reload, REFRESH_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [reload]);

  // "Mark as handled" on a missed dose: hides that card until the app is closed
  // (the server doesn't know about it)
  const markHandled = useCallback((eventId: number) => {
    setHandledIds((prev) => [...prev, eventId]);
  }, []);

  return { todayDoses, handledIds, markHandled, reload };
}
