import { postJson } from '../api/client';
import { logOut } from './logout';

export type CompartmentsResult = { ok: true } | { ok: false; message: string };

export const ALL_COMPARTMENTS = [1, 2, 3, 4, 5, 6];

// open = true sends /open, open = false sends /close.
export async function setCompartmentsOpen(
  open: boolean,
  compartments: number[]
): Promise<CompartmentsResult> {
  const path = open ? '/api/compartments/open' : '/api/compartments/close';

  try {
    const { status } = await postJson(path, { compartments });

    if (status >= 200 && status < 300) return { ok: true };

    if (status === 401) {
      await logOut();
    }

    return { ok: false, message: 'Could not reach the compartments. Please try again later.' };
  } catch {
    return { ok: false, message: 'Could not reach the server. Check your internet and try again.' };
  }
}
