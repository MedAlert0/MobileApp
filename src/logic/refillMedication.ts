import { postJson } from '../api/client';
import { logOut } from './logout';

export type RefillResult = { ok: true } | { ok: false; message: string };

// Adds `amount` pills to the medication's compartment.
export async function refillMedication(medicationId: number, amount: number): Promise<RefillResult> {
  try {
    const { status, data } = await postJson('/api/medications/refill', { medicationId, amount });

    if (status === 200) return { ok: true };

    if (status === 401) {
      await logOut();
    }

    // 400/404 come with the server's reason, e.g. "amount must be a positive integer."
    return { ok: false, message: data?.error ?? 'Could not refill. Please try again later.' };
  } catch {
    return { ok: false, message: 'Could not reach the server. Check your internet and try again.' };
  }
}
