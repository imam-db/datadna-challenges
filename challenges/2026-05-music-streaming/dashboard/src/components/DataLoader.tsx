// Fetches the dashboard data, a separate hashed file (ADR 0006), then renders the app with it.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { DashboardData } from '../lib/types';

type State = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: DashboardData };

export function DataLoader({ url, children }: { url: string; children: (data: DashboardData) => ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setState({ status: 'loading' });
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<DashboardData>;
      })
      .then((data) => live && setState({ status: 'ready', data }))
      .catch((err) => {
        console.error('Dashboard data could not be loaded', err);
        if (live) setState({ status: 'failed' });
      });
    return () => {
      live = false;
    };
  }, [url, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (state.status === 'ready') return <>{children(state.data)}</>;
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6 text-center text-sm text-muted">
      {state.status === 'loading' ? (
        <p role="status">Loading data…</p>
      ) : (
        <div role="alert" className="space-y-3">
          <p>The data could not be loaded.</p>
          <button type="button" onClick={retry} className="rounded border border-line px-3 py-1 text-body hover:border-accent hover:text-accent">
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
