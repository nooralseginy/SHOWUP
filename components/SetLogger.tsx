"use client";

import { useState } from "react";
import type { PlannedExercise, SetLog } from "@/lib/types";
import { formatSet, type Performance } from "@/lib/performance";
import { showWeight, toKg, weightStep, type Units } from "@/lib/units";
import Stepper from "./Stepper";

interface Props {
  planned: PlannedExercise;
  logs: SetLog[];
  currentSet: number;
  onComplete: (log: SetLog) => void;
  previous?: Performance;
  units: Units;
}

export default function SetLogger({ planned, logs, currentSet, onComplete, previous, units }: Props) {
  const { exercise } = planned;
  const isHold = exercise.id === "plank";
  const previousSet = previous?.sets[Math.min(currentSet - 1, previous.sets.length - 1)];
  const lastSet = logs.findLast?.(l => l.done);
  const lastWeight = lastSet?.weight ?? previousSet?.weight ?? 0;
  const [reps, setReps] = useState(String(planned.reps));
  const [weight, setWeight] = useState(showWeight(lastWeight, units));
  const [rpe, setRpe] = useState("");
  const r = reps.trim() === "" ? NaN : Number(reps), w = !exercise.weighted ? 0 : weight.trim() === "" ? NaN
    // Untouched, keep the exact stored weight instead of a rounded conversion.
    : weight === showWeight(lastWeight, units) ? lastWeight : toKg(Number(weight), units);
  const valid = Number.isFinite(r) && r > 0 && r <= 100000 && Number.isFinite(w) && w >= 0 && w <= 100000
    && (!rpe || (Number(rpe) >= 1 && Number(rpe) <= 10 && Number.isInteger(Number(rpe) * 2)));

  return (
    <form className="logger" noValidate onSubmit={event => {
      event.preventDefault();
      if (valid) onComplete({ reps: r, weight: w, done: true, ...(rpe ? { rpe: Number(rpe) } : {}) });
    }}>
      <Stepper label={isHold ? "seconds" : "reps"} value={reps} onChange={setReps} step={isHold ? 5 : 1} min={1} max={100000} start={planned.reps} />
      {exercise.weighted && <Stepper label={units} value={weight} onChange={setWeight} step={weightStep(units)} min={0} max={100000} decimal snap={units === "lb"} />}
      <Stepper small label="effort, 1 easy to 10 all out (optional)" value={rpe} onChange={setRpe} step={0.5} min={1} max={10} start={7} placeholder="–" decimal accepts={0.5} />
      {rpe && <button type="button" className="text-button center" onClick={() => setRpe("")}>Clear effort</button>}
      <p className="quiet last">{previousSet ? <>Last time: <b>{formatSet(previousSet, exercise, units)}</b></> : lastSet ? <>Last set: <b>{formatSet(lastSet, exercise, units)}</b></> : "First time logging this one"}</p>
      <button className="go" disabled={!valid}>Log set {currentSet} of {planned.sets}</button>
    </form>
  );
}
