import type { SessionPlan, SetLog } from "@/lib/types";
import { ROPE, roundsOf } from "@/lib/circuit";

type Group = { key: string; plates: { state: "on" | "now" | ""; small: boolean }[] };

/** Every set is a plate on the bar. Lifts group by exercise; circuits group by round. */
export default function LoadBar({ plan, logs, at, large }: { plan: SessionPlan; logs: SetLog[][]; at?: { exerciseIdx: number; setIdx: number }; large?: boolean }) {
  const total = plan.exercises.reduce((sum, p) => sum + p.sets, 0), done = logs.flat().filter(log => log.done).length;
  const state = (i: number, s: number) => logs[i]?.[s]?.done ? "on" as const : at?.exerciseIdx === i && at.setIdx === s ? "now" as const : "" as const;
  let groups: Group[];
  if (plan.circuit) {
    const rounds = Array.from({ length: roundsOf(plan) }, (_, r) => ({ key: `r${r}`, plates: plan.exercises.flatMap((p, i) => r < p.sets ? [{ state: state(i, r), small: p.exercise.id === ROPE }] : []) }));
    // Too many to see one by one, so each plate is a whole round.
    groups = total <= 36 ? rounds : [{ key: "rounds", plates: rounds.map(({ plates }) => ({ small: false, state: plates.every(p => p.state === "on") ? "on" : plates.some(p => p.state) ? "now" : "" })) }];
  } else groups = plan.exercises.map((p, i) => ({ key: p.exercise.id + i, plates: Array.from({ length: p.sets }, (_, s) => ({ state: state(i, s), small: p.exercise.tier === "accessory" })) }));
  let n = 0;
  return (
    <div className={`bar${large ? " large" : ""}`} role="progressbar" aria-label="Sets logged" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={`${done} of ${total} sets`}>
      <span className="collar" />
      {groups.map(group => (
        <span className={`stack${groups.length === 1 ? " only" : ""}`} key={group.key} style={{ flexGrow: group.plates.length }}>
          {group.plates.map((p, s) => <i key={s} className={`${p.state}${p.small ? " small" : ""}`} style={large ? { animationDelay: `${n++ * 45}ms` } : undefined} />)}
        </span>
      ))}
      <span className="sleeve" />
    </div>
  );
}
