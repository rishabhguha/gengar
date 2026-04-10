import { useState, useRef, useCallback } from 'react';

export function useTimer() {
  const [remaining, setRemaining] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef(null);
  const onExpireRef = useRef(null);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const start = useCallback((seconds, onExpire) => {
    stop();
    onExpireRef.current = onExpire;
    setRemaining(seconds);
    setIsRunning(true);

    let current = seconds;
    intervalRef.current = setInterval(() => {
      current -= 1;
      if (current <= 0) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setRemaining(0);
        setIsRunning(false);
        onExpireRef.current?.();
      } else {
        setRemaining(current);
      }
    }, 1000);
  }, [stop]);

  const reset = useCallback(() => {
    stop();
    setRemaining(0);
  }, [stop]);

  return { remaining, isRunning, start, stop, reset };
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
