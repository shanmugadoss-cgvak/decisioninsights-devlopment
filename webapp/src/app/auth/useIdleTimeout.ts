import { useCallback, useEffect, useRef, useState } from 'react';

export interface IdleTimeoutOptions {
  /** Inactivity before the warning appears (ms). */
  readonly warnAfterMs: number;
  /** Time the warning stays up before sign-out (ms). */
  readonly signOutAfterMs: number;
  /** Called when the countdown runs out. */
  readonly onTimeout: () => void;
}

export interface IdleTimeoutState {
  readonly warning: boolean;
  /** Seconds left before sign-out while the warning is shown. */
  readonly secondsLeft: number;
  /** "Stay signed in": hides the warning and restarts the inactivity timer. */
  readonly stay: () => void;
}

const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const;

/**
 * Inactivity timer (DI-FR-LG-05; FedRAMP AC-11, AC-12; WCAG 2.2.1). Activity restarts the
 * timer only while no warning is shown: once the warning is up, only "Stay signed in" keeps
 * the session, so an accidental mouse move can't hide it.
 */
export function useIdleTimeout({
  warnAfterMs,
  signOutAfterMs,
  onTimeout,
}: IdleTimeoutOptions): IdleTimeoutState {
  const fullCountdown = Math.ceil(signOutAfterMs / 1000);
  const [warning, setWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(fullCountdown);
  const onTimeoutRef = useRef(onTimeout);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  const [cycle, setCycle] = useState(0);
  const stay = useCallback(() => {
    setWarning(false);
    setCycle((value) => value + 1);
  }, []);

  // Phase 1: wait for inactivity, then show the warning with a full countdown.
  useEffect(() => {
    if (warning) return undefined;
    const showWarning = () => {
      setSecondsLeft(fullCountdown);
      setWarning(true);
    };
    let timer = window.setTimeout(showWarning, warnAfterMs);
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(showWarning, warnAfterMs);
    };
    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, restart, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, restart);
    };
  }, [warning, warnAfterMs, fullCountdown, cycle]);

  // Phase 2: count down while the warning is shown.
  useEffect(() => {
    if (!warning) return undefined;
    const deadline = Date.now() + signOutAfterMs;
    const interval = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        window.clearInterval(interval);
        setWarning(false);
        onTimeoutRef.current();
      }
    }, 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [warning, signOutAfterMs]);

  return { warning, secondsLeft, stay };
}
