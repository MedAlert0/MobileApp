import { postJson } from '../api/client';
import { logOut } from './logout';

export type SaveResult = { ok: true } | { ok: false; message: string };

export async function saveMedication(body: object): Promise<SaveResult> {
  try {
    const { status, data } = await postJson('/api/medications', body);

    if (status === 201) return { ok: true };

    if (status === 401) {
      await logOut();
    }
    
    // 400/409 come with the server's reason, e.g. "Each intake time must be in HH:MM format."
    return { ok: false, message: data?.error ?? 'Could not save. Please try again later.' };
  } catch {
    return { ok: false, message: 'Could not reach the server. Check your internet and try again.' };
  }
}