"use client";

import { useState } from "react";
import { exerciseSeries, formatSet } from "@/lib/performance";
import { fromKg, type Units } from "@/lib/units";
import type { Exercise, SessionRecord } from "@/lib/types";

export default function ExerciseTrends({ records, units }: { records: SessionRecord[]; units: Units }) {
  const exercises = [...new Map(records.flatMap(record => record.plan.exercises.map(p => [p.exercise.id, p.exercise] as const))).values()]
    .filter(exercise => exerciseSeries(records, exercise).length > 0).sort((a, b) => a.name.localeCompare(b.name));
  const [selectedId, setSelectedId] = useState("");
  const exercise: Exercise | undefined = exercises.find(ex => ex.id === selectedId) ?? exercises[0];
  if (!exercise) return null;
  const points = exerciseSeries(records, exercise).slice(-12);
  const metric = exercise.weighted ? `${units}, heaviest set` : exercise.id === "plank" ? "seconds, longest hold" : "reps, best set";
  const values = points.map(p => exercise.weighted ? fromKg(p.top.weight, units) : p.top.reps);
  const min = Math.min(...values), max = Math.max(...values);
  const x = (i: number) => points.length === 1 ? 150 : 6 + i / (points.length - 1) * 288;
  const y = (value: number) => max === min ? 50 : 92 - (value - min) / (max - min) * 84;
  const date = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return <section aria-labelledby="exercise-trends-title">
    <h2 id="exercise-trends-title">Exercise trends</h2>
    <label className="hide" htmlFor="trend-exercise">Choose an exercise</label>
    <select id="trend-exercise" value={exercise.id} onChange={event => setSelectedId(event.target.value)}>
      {exercises.map(ex => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
    </select>
    <p className="trend-now"><span className="hero-number">{values.at(-1)}</span>{metric}, {date(points.at(-1)!.endedAt)}</p>
    {points.length > 1 ? <svg viewBox="0 0 300 100" className="trend" role="img" aria-label={`${exercise.name}: ${metric}. Exact sets are listed below.`}>
      <path d={`M ${points.map((p, i) => `${x(i)},${y(values[i])}`).join(" L ")}`} />
      {points.map((p, i) => <circle key={p.sessionId} cx={x(i)} cy={y(values[i])} r={i === points.length - 1 ? 5 : 2.5}><title>{date(p.endedAt)}: {formatSet(p.top, exercise, units)}</title></circle>)}
    </svg> : <p className="quiet">One session logged. The next one starts the line.</p>}
    <details className="plain"><summary>Every logged best</summary>
      <ol className="rows">{points.slice().reverse().map(p => <li key={p.sessionId}><span className="quiet">{date(p.endedAt)}</span><span>{formatSet(p.top, exercise, units)}</span></li>)}</ol>
    </details>
  </section>;
}
