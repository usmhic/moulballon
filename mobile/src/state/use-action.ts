import { useCallback, useRef, useState } from 'react';
import { haptics } from '@/device/haptics';

/** One thing at a time: a second tap does nothing while the first is on its way. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const running = useRef(false);

  const run = useCallback(async (action: () => Promise<void>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      haptics.success();
      return true;
    } catch (e) {
      haptics.error();
      setError(e);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, error, run };
}
