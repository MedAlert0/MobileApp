import { useEffect, useRef } from 'react';

const FIRST_REPEAT_MS = 250;
const FASTEST_MS = 40;

// Pressable props for a +/- button: a tap runs `action` once, holding it repeats and
// speeds up until released. `action` returns false to stop early (e.g. at the max).
// Long press (not press-in) starts it, so scrolling past a button doesn't change values.
export function useHoldRepeat(action: () => boolean | void) {
  // Each repeat must see the newest value, not the one from when the hold started
  const latest = useRef(action);
  latest.current = action;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  function repeat(delay: number) {
    if (latest.current() === false) return;
    timer.current = setTimeout(() => repeat(Math.max(FASTEST_MS, delay * 0.85)), delay);
  }

  return {
    onPress: () => { latest.current(); },
    onLongPress: () => repeat(FIRST_REPEAT_MS),
    onPressOut: stop,
    delayLongPress: 300,
  };
}
