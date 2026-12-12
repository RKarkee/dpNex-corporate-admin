"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * A deadline-driven countdown for the numbers the API hands back
 * (`resend_available_in`, `expires_in`, `retry_after`). Never hard-code them.
 */
export function useCountdown() {
  const [seconds, setSeconds] = useState(0);
  const [endsAt, setEndsAt] = useState(0);

  useEffect(() => {
    if (!endsAt) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) setEndsAt(0);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  const start = useCallback((value: number | null | undefined) => {
    const safe = typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.ceil(value) : 0;
    setSeconds(safe);
    setEndsAt(safe ? Date.now() + safe * 1000 : 0);
  }, []);

  const stop = useCallback(() => {
    setSeconds(0);
    setEndsAt(0);
  }, []);

  return { seconds, active: seconds > 0, start, stop };
}

/** 59 → "0:59", 600 → "10:00". */
export function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Rule 4 of the guide: minutes rounded up; under a minute, seconds. */
export function tooManyAttempts(totalSeconds: number): string {
  if (totalSeconds < 60) {
    return `Too many attempts. Try again in ${totalSeconds} second${totalSeconds === 1 ? "" : "s"}.`;
  }
  const minutes = Math.ceil(totalSeconds / 60);
  return `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}
