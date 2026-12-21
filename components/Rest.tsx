"use client";

import { useEffect, useRef } from "react";
import PlateTimer, { useCountdown } from "./PlateTimer";

function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.type = "sine";
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
    o.start();
    o.stop(ctx.currentTime + 0.85);
    setTimeout(() => ctx.close(), 1000);
  } catch { /* Sound is optional. */ }
}

export default function Rest({ seconds, title, detail, onDone }: { seconds: number; title: string; detail: string; onDone: () => void }) {
  const skipped = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const { remaining, finish } = useCountdown(seconds, () => {
    if (!skipped.current) { navigator.vibrate?.([180, 80, 180]); chime(); }
    onDone();
  });
  useEffect(() => { button.current?.focus({ preventScroll: true }); }, []);

  return (
    <section className="rest" aria-label="Rest">
      <PlateTimer seconds={seconds} remaining={remaining} label="REST" />
      <div className="rest-next">
        <p className="quiet">Next</p>
        <h2>{title}</h2>
        <p className="quiet">{detail}</p>
      </div>
      <button ref={button} className="go" onClick={() => { skipped.current = true; finish(); }}>Skip rest</button>
    </section>
  );
}
