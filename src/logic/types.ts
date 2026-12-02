export type Schedule = {
    time: string;
    frequencyType: 'daily' | 'interval';
    intervalDays: number;
};

export type Medication = {
    id: number;
    name: string;
    compartment: number;
    dosagePerIntake: number;
    safe_timeframeHours: number | null;
    startDate: string;
    endDate: string | null;
    scheduled_amount: number;
    inserted_amount: number;
    current_amount: number;
    schedules: Schedule[];

};


export type DoseStatus = 'upcoming' | 'pending' | 'started' | 'taken' | 'missed';

export type SchedulePill = {
    id: number;
    name: string;
    compartment: number;
    quantity: number;
};

// One dose as returned by GET /api/schedule. `time` is local HH:mm.
export type ScheduleDose = {
    eventId: number;
    time: string;
    status: DoseStatus;
    status_updated_at: string;
    pills: SchedulePill[];
};

export type ScheduleDay = {
    date: string; // YYYY-MM-DD, local
    doses: ScheduleDose[];
};

// A dose with its local date/time resolved to an absolute moment.
export type CalendarDose = ScheduleDose & {
    at: Date;
};
