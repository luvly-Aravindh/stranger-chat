import { useEffect, useState } from 'react';
import { SERVER_URL } from '../utils/helpers';

const POLL_INTERVAL_MS = 20_000;

/**
 * Polls the backend's public stats endpoint so the home page can show
 * whether the service is reachable and roughly how many people are online.
 */
export default function useServerStatus() {
  const [state, setState] = useState({ status: 'checking', online: 0 });

  useEffect(() => {
    let controller;

    async function check() {
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch(`${SERVER_URL}/api/stats`, { signal: controller.signal });
        if (!res.ok) throw new Error('Bad response');
        const data = await res.json();
        setState({ status: 'online', online: Number(data.online) || 0 });
      } catch (err) {
        if (err.name !== 'AbortError') setState({ status: 'offline', online: 0 });
      }
    }

    check();
    const timer = setInterval(check, POLL_INTERVAL_MS);
    return () => {
      clearInterval(timer);
      controller?.abort();
    };
  }, []);

  return state;
}
