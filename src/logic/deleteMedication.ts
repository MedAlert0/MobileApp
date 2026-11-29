import { deleteJson } from '../api/client';
import { logOut } from './logout';

export type DeleteResult = { ok: true } | { ok: false; message: string };

export async function deleteMedication(id: number): Promise<DeleteResult> {
  try {
    const { status } = await deleteJson(`/api/medications?id=${id}`);

    if (status === 200 || status === 204) return { ok: true };

    if (status === 401) {
      await logOut();
    }

    return { ok: false, message: 'Could not empty the compartment. Please try again later.' };
  } catch {
    return { ok: false, message: 'Could not reach the server. Check your internet and try again.' };
  }
}