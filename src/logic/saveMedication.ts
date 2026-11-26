import { postJson } from '../api/client';
import { logOut } from './logout';

export type SaveResult = { ok: true } | { ok: false; message: string };

export async function saveMedication(body: object): Promise<SaveResult> {
  try {
    const { status } = await postJson('/api/medications', body);

    if (status === 201) return { ok: true };

    if (status === 401) {
      await logOut();
    }
    
    return { ok: false, message: 'Could not save. Please try again later.' };
  } catch {
    return { ok: false, message: 'Could not reach the server. Check your internet and try again.' };
  }
}