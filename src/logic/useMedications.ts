import { useEffect, useState } from 'react';
import { getJson } from '../api/client';
import { logOut } from './logout';
import { Medication } from './types';

export function useMedications() {
    const [medications, setMedications] = useState<Medication[]> ([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

useEffect(() => {
    async function load() {
        try {
            const {status,data} = await getJson('/api/medications');

            if (status === 200) {
                    setMedications(data.medications);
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
        }
        load();
  }, []);
  return {medications,loading, error};
}