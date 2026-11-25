import { useEffect, useState } from 'react';
import { getToken } from '../api/token';

export function useLoggedIn() {
    const [checking, setChecking] = useState(true);
    const [loggedIn, setLoggedIn] = useState(false);

    useEffect(() => {
        async function check() {
            const token = await getToken();
            setLoggedIn(token !== null);
            setChecking(false);
        }
        check();
    }, []);

    return { checking, loggedIn };
}