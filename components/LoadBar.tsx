import type { SessionPlan, SetLog } from "@/lib/types";

/** Every set is a plate on the bar. Main lifts are the tall ones; logged sets are filled in. */
export default function LoadBar({ plan, logs, at, large }: { plan: SessionPlan; logs: SetLog[][]; at?: { exerciseIdx: number; setIdx: number }; large?: boolean }) {
  const total = plan.exercises.reduce((sum, p) => sum + p.sets, 0);
  const done = logs.flat().filter(log => log.done).length;
  return (
    <div className={`bar${large ? " large" : ""}`} role="progressbar" aria-label="Sets logged" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={`${done} of ${total} sets`}>
      <span className="collar" />
      {plan.exercises.map((p, i) => (
        <span className={`stack ${p.exercise.tier}`} key={p.exercise.id + i} style={{ flexGrow: p.sets }}>
          {Array.from({ length: p.sets }, (_, s) => (
            <i key={s} className={logs[i]?.[s]?.done ? "on" : at?.exerciseIdx === i && at.setIdx === s ? "now" : ""} style={large ? { animationDelay: `${(plan.exercises.slice(0, i).reduce((n, x) => n + x.sets, 0) + s) * 45}ms` } : undefined} />
          ))}
        </span>
      ))}
      <span className="sleeve" />
    </div>
  );
}
