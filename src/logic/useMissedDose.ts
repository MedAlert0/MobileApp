import { useCallback, useEffect, useState } from 'react';
import { getJson } from '../api/client';
import { formatLocalTime, localDateTime, localDayKey } from './dates';
import { ScheduleDay } from './types';

// A dose from today, e.g. one the server marked as 'missed'
export type MissedDose = {
  eventId: number;
  time: string; // "08:00", phone's own time
  names: string; // "Metformin · Vitamin D"
};

// A dose that is happening right now:
// 'pending' = it's due and the pill box alarm is ringing
// 'started' = they pressed the button on the box, but aren't done yet
export type CurrentDose = MissedDose & {
  status: 'pending' | 'started';
};

const REFRESH_SECONDS = 30; // pending/started change fast, so check often

// Asks the server for today's schedule and finds missed doses and the dose
// that is happening right now.
export function useMissedDose() {
  const [missedDoses, setMissedDoses] = useState<MissedDose[]>([]);
  const [currentDose, setCurrentDose] = useState<CurrentDose | null>(null);
  const [handledIds, setHandledIds] = useState<number[]>([]);

  const reload = useCallback(async () => {
    // The server uses the same local dates and times as the phone
    const today = localDayKey(new Date()); // "2026-12-02"

    try {
      const { status, data } = await getJson(`/api/schedule?from=${today}&to=${today}`);
      if (status !== 200) return; // keep showing what we had

      const days: ScheduleDay[] = data?.days ?? [];
      const result: MissedDose[] = [];
      let current: CurrentDose | null = null;

      for (const day of days) {
        if (day.date !== today) continue;
        for (const dose of day.doses) {
          const at = localDateTime(day.date, dose.time);
          const info = {
            eventId: dose.eventId,
            time: formatLocalTime(at),
            names: dose.pills.map((pill) => pill.name).join(' · '),
          };

          if (dose.status === 'missed') {
            result.push(info);
          } else if (dose.status === 'pending' || dose.status === 'started') {
            // If there are two, 'started' wins: they are busy with that one
            if (current === null || dose.status === 'started') {
              current = { ...info, status: dose.status };
            }
          }
        }
      }

      result.sort((a, b) => a.time.localeCompare(b.time));
      setMissedDoses(result);
      setCurrentDose(current);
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

  // Hides the card until the app is closed (the server doesn't know about it)
  const markHandled = useCallback((eventId: number) => {
    setHandledIds((prev) => [...prev, eventId]);
  }, []);

  const missedDose = missedDoses.find((dose) => !handledIds.includes(dose.eventId)) ?? null;

  // All of today's missed doses, also the handled ones (for the Today list)
  return { currentDose, missedDose, missedToday: missedDoses, markHandled, reload };
}
