import { useCallback,useEffect, useState } from 'react';
import { getJson } from '../api/client';
import { logOut } from './logout';
import { Medication } from './types';

export function useMedications() {
    const [medications, setMedications] = useState<Medication[]> ([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

const load = useCallback(async () => {
    // Don't clear the old error here: while retrying, the screen would briefly
    // look like "no medicine set up". It's cleared once the medicines arrive.
    
    try {
        const { status, data } = await getJson('/api/medications');

            if (status === 200) {
                    setMedications(data.medications);
                    setError('');
            } else if (status === 401) {
                await logOut();
                return;
            } else {
                setError('Could not load your medications. Please try again later.');
            }
            } catch {
                setError('Could not reach the server. Check your internet and try again.');
            }
            setLoading(false);
 }, []);

 useEffect(() => {
    load();
 }, [load]);

    return { medications, loading, error, reload: load };
    }