export const SAFE_TIMEFRAME_HOURS = 2;


export type SetupInput = {
  compartment: number;
  name: string;
  pillsPerDose: string;
  timesText: string;
  everyDay: boolean;
  intervalDays: string;
  startDate: string;
  ongoing: boolean;
  endDate: string;
  fewerPills: boolean;
  pillsInserted: string;
};


export type FormErrors = {
  name?: string;
  pillsPerDose?: string;
  times?: string; // hours:minutes
  intervalDays?: string;
  startDate?: string; //yyyy-mm-dd
  endDate?: string;
  pillsInserted?: string;
};

function toDateText(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayText(): string {
  return toDateText(new Date());
}

export function parseTimes(text: string): string[] {
  return text.split(',').map((t) => t.trim());
}

function daysBetween(start: string, end: string): number {
  const ms = new Date(end + 'T00:00:00').getTime() - new Date(start + 'T00:00:00').getTime();
  return Math.round(ms / (24 * 60 * 60 * 1000)) + 1;
}

export function calcPillsNeeded(input: SetupInput): number {
  const days = daysBetween(input.startDate, input.endDate);
  const every = input.everyDay ? 1 : Number(input.intervalDays);
  const intakeDays = Math.ceil(days / every); 
  return intakeDays * parseTimes(input.timesText).length * Number(input.pillsPerDose);
}

export function buildMedicationBody(input: SetupInput) {

  const inserted = input.ongoing || input.fewerPills ? Number(input.pillsInserted) : calcPillsNeeded(input);

  return {
    name: input.name,
    compartment: input.compartment,
    dosagePerIntake: Number(input.pillsPerDose),
    safe_timeframeHours: SAFE_TIMEFRAME_HOURS,
    startDate: input.startDate,
    endDate: input.ongoing ? null : input.endDate,
    scheduled_amount: input.ongoing ? inserted : calcPillsNeeded(input),
    inserted_amount: inserted,
    frequencyType: input.everyDay ? 'daily' : 'interval',
    intervalDays: input.everyDay ? 0 : Number(input.intervalDays),
    intakeTimes: parseTimes(input.timesText),
  };
}