import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatCountdown } from './IdleTimeout';
import { useIdleTimeout } from './useIdleTimeout';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('useIdleTimeout (DI-FR-LG-05)', () => {
  it('warns after inactivity, counts down and times out', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() =>
      useIdleTimeout({ warnAfterMs: 1000, signOutAfterMs: 3000, onTimeout }),
    );
    expect(result.current.warning).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.warning).toBe(true);
    expect(result.current.secondsLeft).toBe(3);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.secondsLeft).toBe(2);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(result.current.warning).toBe(false);
  });

  it('restarts the timer on activity before the warning', () => {
    const { result } = renderHook(() =>
      useIdleTimeout({ warnAfterMs: 1000, signOutAfterMs: 3000, onTimeout: vi.fn() }),
    );
    act(() => {
      vi.advanceTimersByTime(800);
      window.dispatchEvent(new Event('keydown'));
      vi.advanceTimersByTime(800);
    });
    expect(result.current.warning).toBe(false);
  });

  it('keeps the warning on activity; only "Stay signed in" hides it', () => {
    const onTimeout = vi.fn();
    const { result } = renderHook(() =>
      useIdleTimeout({ warnAfterMs: 1000, signOutAfterMs: 3000, onTimeout }),
    );
    act(() => {
      vi.advanceTimersByTime(1000);
      window.dispatchEvent(new Event('pointermove'));
    });
    expect(result.current.warning).toBe(true);
    act(() => {
      result.current.stay();
    });
    expect(result.current.warning).toBe(false);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onTimeout).not.toHaveBeenCalled();
    expect(result.current.warning).toBe(true);
  });
});

describe('formatCountdown', () => {
  it('formats minutes and seconds', () => {
    expect(formatCountdown(120)).toBe('2:00');
    expect(formatCountdown(65)).toBe('1:05');
    expect(formatCountdown(9)).toBe('0:09');
  });
});
