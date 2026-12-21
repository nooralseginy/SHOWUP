"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { TIMES, type PlateTime } from "@/lib/plates";

interface Props {
  value: PlateTime;
  onChange: (value: PlateTime) => void;
  /** Goes up by one each time the plate should spin a full turn on its way to `value`. */
  spins?: number;
}

const wrap = (n: number) => ((n % 4) + 4) % 4;

/** A bumper plate with a time on each quarter. Turn it, tap a number, or use the arrow keys. */
export default function PlateDial({ value, onChange, spins = 0 }: Props) {
  // Quarter turns, unbounded, so going past 60 carries on round to 15.
  const [turn, setTurn] = useState<number>(() => TIMES.indexOf(value));
  const [held, setHeld] = useState(false);
  const drag = useRef({ angle: 0, turn: 0, moved: 0, speed: 0, at: 0 });
  const lastSpins = useRef(spins);

  useEffect(() => {
    const extra = spins - lastSpins.current;
    lastSpins.current = spins;
    setTurn(current => {
      const from = Math.round(current);
      if (!extra && TIMES[wrap(from)] === value) return current;
      const step = wrap(TIMES.indexOf(value) - from);
      return from + (step === 3 && !extra ? -1 : step) + extra * 4;
    });
  }, [value, spins]);

  function pick(next: number) {
    const time = TIMES[wrap(Math.round(next))];
    if (time !== value) { navigator.vibrate?.(8); onChange(time); }
  }
  function angle(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180 / Math.PI;
  }
  function down(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { angle: angle(event), turn: Math.round(turn), moved: 0, speed: 0, at: event.timeStamp };
    setHeld(true);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!held) return;
    const d = drag.current, now = angle(event);
    const step = (((now - d.angle + 540) % 360) - 180) / 90;
    d.angle = now; d.turn -= step; d.moved += Math.abs(step);
    d.speed = -step / Math.max(1, event.timeStamp - d.at); d.at = event.timeStamp;
    setTurn(d.turn);
    pick(d.turn);
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    if (!held) return;
    setHeld(false);
    const d = drag.current;
    let next: number;
    if (event.type === "pointerup" && d.moved < 0.06) {
      const quarter = Math.round((angle(event) + 90) / 90);
      next = Math.round(d.turn) + (quarter === 3 ? -1 : quarter);
    } else {
      const idle = event.timeStamp - d.at > 80;
      next = Math.round(d.turn + (idle ? 0 : Math.max(-0.4, Math.min(0.4, d.speed * 90))));
    }
    setTurn(next);
    pick(next);
  }
  function key(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 0;
    const to = event.key === "Home" ? 0 : event.key === "End" ? 3 : TIMES.indexOf(value) + step;
    if (!step && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    if (TIMES[to]) onChange(TIMES[to]);
  }

  return (
    <div className={`dial${held ? " held" : ""}`} role="slider" tabIndex={0} aria-label="Workout length" aria-valuemin={15} aria-valuemax={60}
      aria-valuenow={value} aria-valuetext={`${value} minutes`} onKeyDown={key}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <svg viewBox="0 0 400 400" aria-hidden="true">
        <g className="dial-turn" style={{ transform: `rotate(${turn * -90}deg)` }}>
          <circle className="rubber" cx="200" cy="200" r="198" />
          <circle className="groove" cx="200" cy="200" r="184" />
          <circle className="dish" cx="200" cy="200" r="74" />
          {TIMES.map((time, i) => (
            <g key={time} transform={`rotate(${i * 90} 200 200)`} className={time === value ? "mark on" : "mark"}>
              <text x="200" y="100" className="mark-time">{time}</text>
              <text x="200" y="121" className="mark-unit">MIN</text>
              <path className="notch" transform="rotate(45 200 200)" d="M200 30v26" />
            </g>
          ))}
          <circle className="steel" cx="200" cy="200" r="50" />
          <circle className="steel-edge" cx="200" cy="200" r="41" />
          {[0, 120, 240].map(a => <circle key={a} className="bolt" cx="200" cy="164" r="3.4" transform={`rotate(${a + 60} 200 200)`} />)}
          <circle className="bore" cx="200" cy="200" r="24" />
        </g>
      </svg>
    </div>
  );
}
