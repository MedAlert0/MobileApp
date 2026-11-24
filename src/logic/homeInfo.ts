import { Medication } from './types';

export function getHomeInfo(medications: Medication[]) {
    const today = new Date();

  const dateText = today.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const emptyCompartments = 6 - medications.length;

  return { dateText, emptyCompartments };
}