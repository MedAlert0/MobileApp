import {Medication} from './types';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// Most pills one compartment can hold.
export const MAX_PILLS = 70;

export function letterFor(compartment: number): string {
    return LETTERS[compartment - 1];
}

export type CompartmentSlot = {
  number: number;
  letter: string;
  medication: Medication | undefined;
};

export function getCompartmentSlots(medications: Medication[]): CompartmentSlot[] {
  return LETTERS.map((letter, index) => {
    const number = index + 1;

    const medication = medications.find((m) => m.compartment === number);
    return { number, letter, medication };
  });
}

export function describeTimes(medication: Medication): string {
  return medication.schedules.map((s) => s.time).join(' · ');
}