import { useEffect, useState } from 'react';

// Live "0:12:34" workout clock (Strong/Hevy-style) while a session is being
// built — ticks every second from draft.startedAt, resets to 0 once the
// draft is cleared (active=false) so it doesn't keep counting a stale time.
export function useElapsedSeconds(startedAt: Date | null, active: boolean): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active || !startedAt) {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Math.round((Date.now() - startedAt.getTime()) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [active, startedAt]);
  return elapsed;
}
