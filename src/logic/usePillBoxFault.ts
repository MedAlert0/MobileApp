import { useCallback, useEffect, useState } from 'react';
import { getJson } from '../api/client';

const BOX_STATE_PATH = '/api/pillbox';

const REFRESH_SECONDS = 30; // check the box as often as the doses

// active = true → show the problem card. since = when the problem started.
export type PillBoxFault = {
  active: boolean;
  since: Date | null;
};

const NO_FAULT: PillBoxFault = { active: false, since: null };

export function usePillBoxFault() {
  const [fault, setFault] = useState<PillBoxFault>(NO_FAULT);
  // Is the smart box connected? null = don't know yet (no answer from the server)
  const [online, setOnline] = useState<boolean | null>(null);
  const [loaded, setLoaded] = useState(false); // false until the first answer

  const reload = useCallback(async () => {
    try {
      const { status, data } = await getJson(BOX_STATE_PATH);
      if (status === 200) {
        const active = data?.fault?.active === true;
        const since = active && data.fault.since ? new Date(data.fault.since) : null;
        setFault({ active, since });
        setOnline(data?.online === true);
      }
    } catch {
    }
    setLoaded(true); // stop waiting, even if it failed
  }, []);

  // Load now, and then again every REFRESH_SECONDS
  useEffect(() => {
    reload();
    const timer = setInterval(reload, REFRESH_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [reload]);

  return { fault, online, loaded, reload };
}
