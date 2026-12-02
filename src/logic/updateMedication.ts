import { putJson } from '../api/client';
import { logOut } from './logout';
import { SaveResult } from './saveMedication';

export async function updateMedication(id: number, body: object): Promise<SaveResult> {
    try {
        const { status, data } = await putJson(`/api/medications?id=${id}`, body);

        if (status === 200 || status === 204) return { ok: true };

        if (status === 401) {
            await logOut();
        }

        return { ok: false, message: data?.error ?? 'Could not save your changes. Please try again later.' };
    } catch {
        return { ok: false, message: 'Could not reach the server. Check your internet and try again.' };
    }
}