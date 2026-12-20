'use client';

import { useEffect, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const SLOW_AFTER_MS = 2500; // show the banner only if the server is slow to answer
const GIVE_UP_AFTER_MS = 90000; // free hosting can take about a minute to wake up

type Status = 'checking' | 'waking' | 'ready' | 'unreachable';

/**
 * The free backend host sleeps after 15 minutes without traffic, and the first
 * request then takes about a minute. This pings /health on load and explains the
 * wait instead of letting the app look broken.
 */
export function ServerStatusBanner() {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    let unmounted = false;
    const controller = new AbortController();
    const slowTimer = setTimeout(() => setStatus((s) => (s === 'checking' ? 'waking' : s)), SLOW_AFTER_MS);
    const giveUpTimer = setTimeout(() => controller.abort(), GIVE_UP_AFTER_MS);

    fetch(`${API_URL}/health`, { signal: controller.signal })
      .then((res) => {
        if (!unmounted) setStatus(res.ok ? 'ready' : 'unreachable');
      })
      .catch(() => {
        // Network error, or gave up after GIVE_UP_AFTER_MS
        if (!unmounted) setStatus('unreachable');
      })
      .finally(() => {
        clearTimeout(slowTimer);
        clearTimeout(giveUpTimer);
      });

    return () => {
      unmounted = true;
      clearTimeout(slowTimer);
      clearTimeout(giveUpTimer);
      controller.abort();
    };
  }, []);

  if (status === 'waking') {
    return (
      <div role="status" className="bg-amber-100 text-amber-900 text-sm text-center px-4 py-2">
        Waking up the server (free hosting sleeps when idle). This can take up to a minute…
      </div>
    );
  }

  if (status === 'unreachable') {
    return (
      <div role="alert" className="bg-red-100 text-red-900 text-sm text-center px-4 py-2">
        Cannot reach the server right now. Please refresh in a minute.
      </div>
    );
  }

  return null;
}
