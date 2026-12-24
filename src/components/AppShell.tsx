import { useEffect, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './ui';

function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

/** Layout, offline notice and update prompt. Updates never reload during a practice round. */
export function AppShell({ children, inRound }: { children: ReactNode; inRound: boolean }) {
  const online = useOnline();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  return (
    <div className="min-h-dvh bg-linear-to-b from-indigo-100 via-violet-50 to-amber-50">
      <main className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))]">
        {!online && (
          <p role="status" className="rounded-xl bg-slate-800 px-4 py-2 text-center text-sm text-white">
            You are offline. Practice still works.
          </p>
        )}
        {needRefresh && (
          <div role="status" className="flex items-center gap-3 rounded-xl bg-indigo-900 px-4 py-2 text-sm text-white">
            <span className="flex-1">
              {inRound ? 'A new version is ready. You can update after this round.' : 'A new version is ready.'}
            </span>
            {!inRound && (
              <Button className="min-h-10 py-1 text-base" onClick={() => void updateServiceWorker(true)}>
                Update
              </Button>
            )}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
