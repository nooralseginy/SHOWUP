"use client";

import { useEffect, useRef, useState } from "react";
import PlateTimer, { useCountdown } from "./PlateTimer";
import Stepper from "./Stepper";
import { countsReps, roundsOf } from "@/lib/circuit";
import { nextOpenSet } from "@/lib/session";
import { beep } from "@/lib/sound";
import type { ActiveSession, Exercise } from "@/lib/types";

const READY = 5;

/** One stretch of the circuit. Counts the last three seconds out loud, then moves on by itself. */
function Interval({ seconds, label, hollow, action, end, onDone }: { seconds: number; label: string; hollow?: boolean; action: string; end: "go" | "stop"; onDone: (spent: number) => void }) {
  const { remaining, running, toggle, finish } = useCountdown(seconds, left => {
    beep(end === "go" ? 1175 : 587, 0.5);
    navigator.vibrate?.(end === "go" ? [120, 60, 120] : 250);
    onDone(Math.max(1, Math.round(seconds - left / 1000)));
  });
  const last = useRef(remaining);
  useEffect(() => {
    if (remaining < last.current && remaining > 0 && remaining <= 3) beep(784, 0.12);
    last.current = remaining;
  }, [remaining]);
  return <>
    <PlateTimer seconds={seconds} remaining={remaining} label={label} hollow={hollow} />
    <div className="circuit-buttons">
      <button className="text-button center" onClick={toggle}>{running ? "Pause timer" : "Resume timer"}</button>
      <button className={hollow ? "go plain-go" : "go"} onClick={finish}>{action}</button>
    </div>
  </>;
}

/** Optional: how many reps the move you just finished came to. */
export function JustDid({ exercise, reps, onChange }: { exercise: Exercise; reps: number; onChange: (reps: number) => void }) {
  const [value, setValue] = useState(reps ? String(reps) : "");
  return <Stepper small label={`${exercise.name.toLowerCase()} reps just now (optional)`} value={value} step={1} min={0} max={1000} start={exercise.defaultReps} placeholder="–"
    onChange={next => { setValue(next); const n = Number(next); if (Number.isInteger(n) && n >= 0 && n <= 1000) onChange(n); }} />;
}

export default function Circuit({ session, onWork, onRest, onReps }: {
  session: ActiveSession; onWork: (seconds: number) => void; onRest: () => void; onReps: (reps: number) => void;
}) {
  const { plan, logs, exerciseIdx, setIdx, resting } = session;
  // A few seconds to get set, at the start and whenever you come back.
  const [ready, setReady] = useState(resting);
  const open = nextOpenSet(plan, logs), at = resting && open ? open : { exerciseIdx, setIdx };
  const now = plan.exercises[at.exerciseIdx], done = plan.exercises[exerciseIdx], rounds = roundsOf(plan);
  const newRound = resting && at.setIdx !== setIdx, id = `${exerciseIdx}-${setIdx}`;
  const following = plan.exercises[at.exerciseIdx + 1] ?? (at.setIdx + 1 < rounds ? plan.exercises[0] : undefined);

  return <section className="circuit" aria-label="Circuit">
    <div className="circuit-now">
      <p className="quiet">{resting || !ready ? "Next" : `Round ${at.setIdx + 1} of ${rounds}`}</p>
      <h1>{now.exercise.name}</h1>
      <p className="cue">{resting || !ready ? now.exercise.cue : following ? `Then ${following.exercise.name.toLowerCase()}` : "Last one"}</p>
    </div>
    {!ready ? <Interval key="ready" seconds={READY} label="GET READY" hollow action="Go now" end="go" onDone={() => setReady(true)} />
      : resting ? <Interval key={`rest-${id}`} seconds={done.restSec} label={newRound ? `ROUND ${at.setIdx + 1} NEXT` : "REST"} hollow action="Skip rest" end="go" onDone={onRest} />
      : <Interval key={`work-${id}`} seconds={plan.circuit!.workSec} label="GO" action="Done early" end="stop" onDone={onWork} />}
    <div className="circuit-reps">{ready && resting && countsReps(done.exercise) && <JustDid key={id} exercise={done.exercise} reps={logs[exerciseIdx][setIdx].reps} onChange={onReps} />}</div>
  </section>;
}
