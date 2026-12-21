"use client";

import Choices from "./Choices";
import Sheet from "./Sheet";
import { EXERCISES } from "@/lib/exercises";
import { MOVES, PACES, type CircuitSetup, type Rope } from "@/lib/circuit";

const ROPES: Record<Rope, string> = { between: "Between moves", once: "Once a round", off: "None" };
const SHORT: Record<string, string> = { "row-machine": "Rower", "hanging-leg-raise": "Leg raise", "kb-swing": "KB swing", lunge: "Lunge" };

export default function CircuitSheet({ setup, summary, onChange, onClose }: { setup: CircuitSetup; summary: string; onChange: (setup: CircuitSetup) => void; onClose: () => void }) {
  const { moves, rope, pace } = setup;
  function toggle(id: string) {
    const next = moves.includes(id) ? moves.filter(m => m !== id) : [...moves, id];
    // With no moves left it's a jump rope circuit, so there has to be a rope.
    onChange({ ...setup, moves: next, rope: next.length || rope !== "off" ? rope : "between" });
  }
  return <Sheet title="Your circuit" onClose={onClose}>
    <h3>Jump rope</h3>
    <Choices label="Jump rope" options={["between", "once", "off"] as const} names={ROPES} value={rope} onChange={value => { if (moves.length || value !== "off") onChange({ ...setup, rope: value }); }} />
    <h3>Moves, in the order you tap them</h3>
    <div className="choices moves" role="group" aria-label="Moves">
      {MOVES.map(id => { const at = moves.indexOf(id), name = SHORT[id] ?? EXERCISES.find(e => e.id === id)!.name;
        return <button type="button" key={id} aria-pressed={at >= 0} onClick={() => toggle(id)}>{at >= 0 && <span className="order">{at + 1}</span>}{name}</button>; })}
    </div>
    <h3>Seconds of work / rest</h3>
    <Choices label="Seconds of work and rest" options={PACES} names={{ "20/10": "20/10", "30/30": "30/30", "40/20": "40/20", "45/15": "45/15" }} value={pace} onChange={value => onChange({ ...setup, pace: value })} />
    <p className="quiet" role="status">{summary}</p>
  </Sheet>;
}
