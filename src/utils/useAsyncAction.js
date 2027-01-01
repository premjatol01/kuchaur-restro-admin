import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Tracks pending async mutations by key (e.g. "save", `delete:${id}`).
 * Blocks duplicate clicks via a ref lock while an action is in flight.
 */
export function useAsyncAction() {
  const [busyKey, setBusyKey] = useState(null);
  const lockRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const run = useCallback(async (key, fn) => {
    if (lockRef.current) return undefined;
    lockRef.current = true;
    setBusyKey(key);
    try {
      return await fn();
    } finally {
      lockRef.current = false;
      if (mountedRef.current) {
        setBusyKey(null);
      }
    }
  }, []);

  const isBusy = useCallback(
    (key) => (key === undefined ? busyKey !== null : busyKey === key),
    [busyKey]
  );

  return { busyKey, isBusy, run };
}
