import { useEffect, useState } from 'react';

/**
 * Staged progressive loading hook:
 * - Stage 1 (initial): Outer shell, navigation header, masthead, and top notices render immediately.
 * - Stage 2 (post-first-paint): Primary Home widgets (schedule card, decor, interactive badges).
 * - Stage 3 (idle after Stage 2): Secondary global drawers, chat assistant, and background auth sync.
 */
export function usePriorityStage(): 1 | 2 | 3 {
  const [stage, setStage] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    let cancelled = false;
    let timer2: number | null = null;
    let idleId: number | null = null;

    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      setStage(2);

      const enterStage3 = () => {
        if (!cancelled) setStage(3);
      };

      const winWithIdle = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };

      if (typeof winWithIdle.requestIdleCallback === 'function') {
        idleId = winWithIdle.requestIdleCallback(enterStage3, { timeout: 450 });
      } else {
        timer2 = window.setTimeout(enterStage3, 240);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (timer2 !== null) window.clearTimeout(timer2);
      const winWithIdle = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId !== null && typeof winWithIdle.cancelIdleCallback === 'function') {
        winWithIdle.cancelIdleCallback(idleId);
      }
    };
  }, []);

  return stage;
}
