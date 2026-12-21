"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Counts down against the clock rather than counting ticks, so a locked phone or
 * background tab shows the right time when you come back.
 */
export function useCountdown(seconds: number, onDone: (leftMs: number) => void) {
  const [remaining, setRemaining] = useState(seconds);
  const [running, setRunning] = useState(true);
  const left = useRef(seconds * 1000);
  const fired = useRef(false);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left.current;
    const tick = () => {
      left.current = Math.max(0, end - Date.now());
      setRemaining(Math.ceil(left.current / 1000));
      if (left.current === 0) { clearInterval(id); finish(); }
    };
    const id = setInterval(tick, 200);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [running]);

  function finish() {
    if (fired.current) return;
    fired.current = true;
    done.current(left.current);
  }
  return { remaining, running, toggle: () => setRunning(r => !r), finish };
}

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The plate as a clock face. Its rim empties as time runs out. */
export default function PlateTimer({ seconds, remaining, label, hollow }: { seconds: number; remaining: number; label: string; hollow?: boolean }) {
  const rim = 2 * Math.PI * 184;
  return (
    <div className={`plate-timer${hollow ? " hollow" : ""}`} role="timer" aria-label={`${label}, ${clock(remaining)} left`}>
      <svg viewBox="0 0 400 400" aria-hidden="true">
        <circle className="rubber" cx="200" cy="200" r="198" />
        <circle className="rim-track" cx="200" cy="200" r="184" />
        <circle className="rim" cx="200" cy="200" r="184" transform="rotate(-90 200 200)" strokeDasharray={rim}
          strokeDashoffset={rim * (1 - (seconds > 0 ? remaining / seconds : 0))} />
        <text x="200" y="112" className="timer-label">{label}</text>
        <text x="200" y="252" className="timer-clock">{clock(remaining)}</text>
      </svg>
    </div>
  );
}
