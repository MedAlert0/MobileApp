import { letterFor } from './compartments';
import { Medication, Schedule } from './types';

const LOW_STOCK_DAYS = 3; // warn when the pills left last 3 days or less (team to confirm)
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// One medicine inside a dose, e.g. "B · Vitamin D · 1 pill"
export type DoseItem = {
  name: string;
  letter: string; // compartment letter
  pills: number;
};

// Everything that has to be taken at one time, e.g. 08:00 → Metformin + Vitamin D
export type Dose = {
  time: string; // "08:00"
  items: DoseItem[];
  isPast: boolean; // true if the time has already passed
};

export type NextDose = {
  time: string;
  items: DoseItem[];
  dayLabel: string; // "Today", "Tomorrow" or "Fri 4 Dec"
  countdown: string; // "in 3 h 5 min" – only for today, otherwise ''
};

export type LowStock = {
  name: string;
  letter: string;
  pillsLeft: number;
  daysLeft: number;
};

// Server date → that day at 00:00 on the phone.
// The server sometimes sends "2026-12-01" and sometimes a full timestamp like
// "2026-11-30T23:00:00.000Z", so both are handled.
function parseServerDate(text: string): Date {
  if (text.includes('T')) {
    const moment = new Date(text); // understands the full timestamp
    return new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());
  }
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// The exact moment of a time on a day, e.g. 1 Dec + "08:00" → 1 Dec 2026 08:00
function atTime(day: Date, time: string): Date {
  const [hour, minute] = time.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
}

// Whole days from one date to another (time of day is ignored)
function daysBetween(from: Date, to: Date): number {
  const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const toMidnight = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((toMidnight.getTime() - fromMidnight.getTime()) / MS_PER_DAY);
}

// Does this medicine have a dose at this schedule time on this day?
function isScheduledOn(medication: Medication, schedule: Schedule, day: Date): boolean {
  const daysSinceStart = daysBetween(parseServerDate(medication.startDate), day);
  if (daysSinceStart < 0) return false; // not started yet

  if (medication.endDate !== null) {
    const daysAfterEnd = daysBetween(parseServerDate(medication.endDate), day);
    if (daysAfterEnd > 0) return false; // already finished
  }

  if (schedule.frequencyType === 'interval') {
    return daysSinceStart % schedule.intervalDays === 0; // e.g. every 2 days: day 0, 2, 4…
  }
  return true; // daily
}

// All doses on one day, grouped by time and sorted from early to late
export function getDosesOn(medications: Medication[], day: Date, now: Date): Dose[] {
  const doses: Dose[] = [];

  for (const medication of medications) {
    for (const schedule of medication.schedules) {
      if (!isScheduledOn(medication, schedule, day)) continue;

      // Is there already a dose at this time? Then add to it, otherwise make a new one.
      let dose = doses.find((d) => d.time === schedule.time);
      if (dose === undefined) {
        dose = { time: schedule.time, items: [], isPast: atTime(day, schedule.time) <= now };
        doses.push(dose);
      }

      dose.items.push({
        name: medication.name,
        letter: letterFor(medication.compartment),
        pills: medication.dosagePerIntake,
      });
    }
  }

  // "08:00" before "13:00" before "21:00"
  doses.sort((a, b) => a.time.localeCompare(b.time));
  return doses;
}

// Which day: "Today", "Tomorrow" or a date like "Fri 4 Dec"
function makeDayLabel(day: Date, now: Date): string {
  const daysAway = daysBetween(now, day);
  if (daysAway === 0) return 'Today';
  if (daysAway === 1) return 'Tomorrow';
  return day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

// How long until the dose, e.g. "in 3 h 5 min". Only for today; other days get ''.
function makeCountdown(day: Date, time: string, now: Date): string {
  if (daysBetween(now, day) !== 0) return '';

  const minutesLeft = Math.ceil((atTime(day, time).getTime() - now.getTime()) / 60000);
  const hours = Math.floor(minutesLeft / 60);
  const minutes = minutesLeft % 60;
  if (hours === 0) return `in ${minutes} min`;
  if (minutes === 0) return `in ${hours} h`;
  return `in ${hours} h ${minutes} min`;
}

// The first dose that hasn't happened yet: today, or on one of the next 31 days
export function getNextDose(medications: Medication[], now: Date): NextDose | null {
  for (let i = 0; i <= 31; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const upcoming = getDosesOn(medications, day, now).find((d) => !d.isPast);

    if (upcoming !== undefined) {
      return {
        time: upcoming.time,
        items: upcoming.items,
        dayLabel: makeDayLabel(day, now),
        countdown: makeCountdown(day, upcoming.time, now),
      };
    }
  }
  return null; // nothing planned
}

// Medicines whose pills run out within LOW_STOCK_DAYS days
export function getLowStock(medications: Medication[], now: Date): LowStock[] {
  const result: LowStock[] = [];

  for (const medication of medications) {
    // How many pills per day, on average ("every 2 days" counts as half)
    let pillsPerDay = 0;
    for (const schedule of medication.schedules) {
      const every = schedule.frequencyType === 'interval' ? schedule.intervalDays : 1;
      pillsPerDay += medication.dosagePerIntake / every;
    }
    if (pillsPerDay === 0) continue;

    const daysLeft = Math.floor(medication.current_amount / pillsPerDay);

    // No warning if the pills last until the end date anyway
    if (medication.endDate !== null && daysLeft >= daysBetween(now, parseServerDate(medication.endDate))) continue;

    if (daysLeft <= LOW_STOCK_DAYS) {
      result.push({
        name: medication.name,
        letter: letterFor(medication.compartment),
        pillsLeft: medication.current_amount,
        daysLeft: daysLeft,
      });
    }
  }
  return result;
}

// Everything the Home screen needs, in one go
export function getHomeInfo(medications: Medication[], now: Date = new Date()) {
  const dateText = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return {
    dateText,
    emptyCompartments: 6 - medications.length,
    todayDoses: getDosesOn(medications, now, now),
    nextDose: getNextDose(medications, now),
    lowStock: getLowStock(medications, now),
  };
}
