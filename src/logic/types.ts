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

