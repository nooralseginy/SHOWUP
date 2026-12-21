import test from "node:test";
import assert from "node:assert/strict";
import { fromKg, showWeight, toKg } from "../lib/units";
import { formatSet, topSet } from "../lib/performance";
import { lift } from "./fixtures";

test("every half pound up to 1000 survives being stored in kg", () => {
  for (let lb = 0; lb <= 1000; lb += 0.5) assert.equal(fromKg(toKg(lb, "lb"), "lb"), lb);
});
test("kilograms are stored and shown untouched", () => {
  assert.equal(toKg(61.25, "kg"), 61.25);
  assert.equal(showWeight(61.25, "kg"), "61.25");
  assert.equal(formatSet({ reps: 8, weight: 61.25, done: true }, lift), "8 × 61.25kg");
});
test("older kg sets read correctly in pounds", () => {
  assert.equal(formatSet({ reps: 8, weight: 60, done: true }, lift, "lb"), "8 × 132.3lb");
  assert.equal(formatSet({ reps: 8, weight: toKg(135, "lb"), done: true }, lift, "lb"), "8 × 135lb");
});
test("equal pounds tie, so reps still decide the top set", () => {
  const set = (reps: number) => ({ reps, weight: toKg(185, "lb"), done: true });
  assert.equal(topSet([set(5), set(7), set(6)], true)?.reps, 7);
});
