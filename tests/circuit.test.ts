import test from "node:test";
import assert from "node:assert/strict";
import { circuitMinutes, circuitTotals, DEFAULT_CIRCUIT, generateCircuit, MOVES, PACES, roundsDone, roundsOf, setupFrom, type CircuitSetup } from "../lib/circuit";
import { EXERCISES } from "../lib/exercises";
import { isActive, isPlan, isRecord } from "../lib/data";
import { advanceSession, createSession, finishRecord, logSet, recordReps, shortenSession } from "../lib/session";
import { exerciseSeries, formatSet } from "../lib/performance";

const make = (setup: CircuitSetup = DEFAULT_CIRCUIT, totalMinutes = 30) => generateCircuit({ setup, totalMinutes, experience: "intermediate", equipment: "full", bodyweightKg: 75 });
const work = { reps: 0, weight: 0, done: true, seconds: 40 };

test("jump rope goes between push-ups, pull-ups and dips by default", () => {
  assert.deepEqual(make().exercises.map(p => p.exercise.id), ["jump-rope", "pushup", "jump-rope", "pullup", "jump-rope", "dip"]);
  assert.equal(roundsOf(make()), 4);
});
test("every move exists, and every length, pace and rope choice fits its time", () => {
  for (const id of MOVES) assert.ok(EXERCISES.some(e => e.id === id), id);
  for (const minutes of [15, 30, 45, 60]) for (const pace of PACES) for (const rope of ["between", "once", "off"] as const) for (const n of [0, 1, 3, MOVES.length]) {
    const plan = make({ moves: MOVES.slice(0, n), rope, pace }, minutes);
    assert.ok(isPlan(plan));
    if (roundsOf(plan) > 1) assert.ok(circuitMinutes(plan) <= Math.ceil(minutes * 1.05) , `${minutes} ${pace} ${rope} ${n}: ${circuitMinutes(plan)}`);
  }
});
test("choices are read back from a saved circuit", () => {
  for (const rope of ["between", "once", "off"] as const) { const setup: CircuitSetup = { moves: ["dip", "pushup", "burpee"], rope, pace: "30/30" }; assert.deepEqual(setupFrom(make(setup)), setup); }
});
test("a circuit runs round by round, resting longer between rounds", () => {
  let s = advanceSession(createSession(make(), "c", 1000)); const order: string[] = [];
  while (s.phase === "working") {
    order.push(`${s.setIdx}:${s.plan.exercises[s.exerciseIdx].exercise.id}`);
    if (order.length === 6) assert.equal(s.plan.exercises[s.exerciseIdx].restSec, 60);
    s = logSet(s, work); assert.ok(isActive(s));
    if (s.phase === "working") s = advanceSession(s);
  }
  assert.equal(order.length, 24);
  assert.deepEqual(order.slice(4, 8), ["0:jump-rope", "0:dip", "1:jump-rope", "1:pushup"]);
  const record = finishRecord(s, 100000);
  assert.ok(isRecord(record)); assert.equal(roundsDone(record.plan, record.logs), 4);
  assert.deepEqual(circuitTotals(record.plan, record.logs).map(t => [t.exercise.id, t.times, t.seconds]), [["jump-rope", 12, 480], ["pushup", 4, 160], ["pullup", 4, 160], ["dip", 4, 160]]);
});
test("optional reps attach to the station just finished and reach trends; timed-only sets do not", () => {
  let s = logSet(advanceSession(createSession(make(), "c", 1000)), work);
  s = logSet(advanceSession(s), work); s = recordReps(s, 18);
  const push = s.plan.exercises[1].exercise, rope = s.plan.exercises[0].exercise, record = finishRecord(s, 5000);
  assert.equal(s.logs[1][0].reps, 18);
  assert.equal(exerciseSeries([record], push)[0].top.reps, 18);
  assert.equal(exerciseSeries([record], rope).length, 0);
  assert.equal(formatSet(s.logs[1][0], push), "18 reps in 40s"); assert.equal(formatSet(work, rope), "40s");
});
test("dropping a round keeps finished work and carries on in order", () => {
  let s = advanceSession(createSession(make(), "c", 1000));
  for (let i = 0; i < 8; i++) s = advanceSession(logSet(s, work));
  s = shortenSession(s, "trim");
  assert.equal(roundsOf(s.plan), 3); assert.equal(s.logs.flat().filter(l => l.done).length, 8);
  assert.deepEqual([s.setIdx, s.exerciseIdx], [1, 2]); assert.ok(isActive(s));
});
