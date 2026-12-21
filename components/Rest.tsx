"use client";

import { useEffect, useRef } from "react";
import { beep } from "@/lib/sound";
import PlateTimer, { useCountdown } from "./PlateTimer";

export default function Rest({ seconds, title, detail, onDone }: { seconds: number; title: string; detail: string; onDone: () => void }) {
  const skipped = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const { remaining, finish } = useCountdown(seconds, () => {
    if (!skipped.current) { navigator.vibrate?.([180, 80, 180]); beep(880, 0.8); }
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
