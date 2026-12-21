import { EXERCISES } from "./exercises";
import { FOCUS_LABEL } from "./generator";
import type { Equipment, Exercise, Experience, SessionPlan, SetLog } from "./types";

export const ROPE = "jump-rope";
/** Moves that work against a clock without setting up a bar. */
export const MOVES = ["pushup", "pullup", "dip", "burpee", "jump-squat", "mountain-climber", "lunge", "inverted-row", "plank", "hanging-leg-raise", "kb-swing", "row-machine"];
export const PACES = ["20/10", "30/30", "40/20", "45/15"] as const;
export type Pace = (typeof PACES)[number];
export type Rope = "between" | "once" | "off";
export interface CircuitSetup { moves: string[]; rope: Rope; pace: Pace }
export const DEFAULT_CIRCUIT: CircuitSetup = { moves: ["pushup", "pullup", "dip"], rope: "between", pace: "40/20" };

const find = (id: string) => EXERCISES.find(e => e.id === id);

export function stations({ moves, rope }: CircuitSetup): Exercise[] {
  const picked = moves.flatMap(id => find(id) ?? []), jump = find(ROPE)!;
  if (!picked.length) return [jump];
  if (rope === "between") return picked.flatMap(move => [jump, move]);
  return rope === "once" ? [jump, ...picked] : picked;
}

export function generateCircuit(opts: { setup: CircuitSetup; totalMinutes: number; experience: Experience; equipment: Equipment; bodyweightKg: number }): SessionPlan {
  const { setup, totalMinutes, ...rest } = opts;
  const list = stations(setup), [workSec, restSec] = setup.pace.split("/").map(Number);
  const roundRestSec = list.length > 2 ? 60 : restSec;
  const total = totalMinutes * 60, warmupSec = Math.max(120, Math.round(total * 0.1)), cooldownSec = Math.max(90, Math.round(total * 0.05));
  const round = list.length * workSec + (list.length - 1) * restSec + roundRestSec;
  // The last round needs no rest after it. Running 5% over beats losing a whole round.
  const rounds = Math.min(99, Math.max(1, Math.floor((total * 1.05 - warmupSec - cooldownSec + roundRestSec) / round)));
  return { focus: "conditioning", experience: rest.experience, equipment: rest.equipment, bodyweightKg: rest.bodyweightKg, totalMinutes, warmupSec, cooldownSec,
    exercises: list.map((exercise, i) => ({ exercise, sets: rounds, reps: exercise.defaultReps, restSec: i === list.length - 1 ? roundRestSec : restSec })),
    circuit: { workSec, restSec, roundRestSec }, createdAt: Date.now() };
}

export const roundsOf = (plan: SessionPlan) => Math.max(...plan.exercises.map(p => p.sets));
/** Whole length in minutes, warm-up and cooldown included. */
export function circuitMinutes(plan: SessionPlan): number {
  const c = plan.circuit!, rounds = roundsOf(plan), n = plan.exercises.length;
  return Math.round((plan.warmupSec + plan.cooldownSec + rounds * (n * c.workSec + (n - 1) * c.restSec) + (rounds - 1) * c.roundRestSec) / 60);
}

/** Reads the choices back out of a saved plan, so the next circuit starts from the last one. */
export function setupFrom(plan: SessionPlan): CircuitSetup {
  const ids = plan.exercises.map(p => p.exercise.id), moves = [...new Set(ids.filter(id => id !== ROPE))], ropes = ids.length - ids.filter(id => id !== ROPE).length;
  const pace = `${plan.circuit!.workSec}/${plan.circuit!.restSec}` as Pace;
  const rope: Rope = !ropes ? "off" : ropes > 1 || moves.length < 2 ? "between" : "once";
  return { moves: moves.filter(id => MOVES.includes(id)), rope, pace: PACES.includes(pace) ? pace : DEFAULT_CIRCUIT.pace };
}

export const sessionLabel = (plan: SessionPlan) => plan.circuit ? "Circuit" : FOCUS_LABEL[plan.focus];

/** One line per move, however many times it appeared in a round. */
export function circuitTotals(plan: SessionPlan, logs: SetLog[][]) {
  const totals = new Map<string, { exercise: Exercise; times: number; seconds: number; reps: number }>();
  plan.exercises.forEach(({ exercise }, i) => {
    const t = totals.get(exercise.id) ?? { exercise, times: 0, seconds: 0, reps: 0 };
    for (const log of logs[i] ?? []) if (log.done) { t.times++; t.seconds += log.seconds ?? 0; t.reps += log.reps; }
    totals.set(exercise.id, t);
  });
  return [...totals.values()];
}
export const roundsDone = (plan: SessionPlan, logs: SetLog[][]) =>
  Array.from({ length: roundsOf(plan) }, (_, r) => plan.exercises.every((p, i) => r < p.sets && logs[i]?.[r]?.done)).filter(Boolean).length;
/** Holds and machines have no useful rep count here. */
export const countsReps = (exercise: Exercise) => ![ROPE, "plank", "row-machine"].includes(exercise.id);
export const spell = (sec: number) => sec < 60 ? `${sec} sec` : `${Math.floor(sec / 60)} min${sec % 60 ? ` ${sec % 60} sec` : ""}`;
