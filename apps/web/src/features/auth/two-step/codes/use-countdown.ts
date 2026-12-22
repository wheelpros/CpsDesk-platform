import { useCallback, useEffect, useState } from "react";

/** Seconds left, down to 0, and a way to start over. */
export function useCountdown(seconds: number, startsNow: boolean) {
  const [left, setLeft] = useState(startsNow ? seconds : 0);
  useEffect(() => {
    if (left === 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return { left, restart: useCallback(() => setLeft(seconds), [seconds]) };
}
