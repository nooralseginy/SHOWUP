"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Circuit, { JustDid } from "@/components/Circuit";
import LoadBar from "@/components/LoadBar";
import PlateTimer, { useCountdown } from "@/components/PlateTimer";
import Rest from "@/components/Rest";
import SetLogger from "@/components/SetLogger";
import Sheet from "@/components/Sheet";
import { COOLDOWNS, WARMUPS } from "@/lib/exercises";
import { circuitMinutes, countsReps, roundsOf, sessionLabel } from "@/lib/circuit";
import { swapExercise } from "@/lib/generator";
import { plateFor } from "@/lib/plates";
import { unlockSound } from "@/lib/sound";
import { finishWorkout, loadData, saveActive } from "@/lib/storage";
import { advanceSession, createSession, finishRecord, logSet, shortenSession, emptyLog, nextOpenSet, pauseSession, recordReps, resumeSession, type ShortMode } from "@/lib/session";
import { previousPerformance } from "@/lib/performance";
import type { Units } from "@/lib/units";
import type { ActiveSession, PlannedExercise, SessionRecord, SetLog } from "@/lib/types";

const work = (p: PlannedExercise) => `${p.sets} × ${p.reps}${p.exercise.id === "plank" ? "s" : ""}`;
const short = (sec: number) => sec < 60 ? `${sec} sec` : `${Math.round(sec / 60)} min`;

/** Warm-up and cooldown: the plate counts down while a short list says what to do. */
function Stage({ label, seconds, items, action, onDone, children }: {
  label: string; seconds: number; items: { name: string; sec: number }[]; action: string; onDone: () => void; children?: ReactNode;
}) {
  const { remaining, running, toggle, finish } = useCountdown(seconds, onDone);
  return <section className="stage">
    <div className="stage-clock">
      <PlateTimer seconds={seconds} remaining={remaining} label={label.toUpperCase()} />
      <button className="text-button center" onClick={toggle}>{running ? "Pause timer" : "Resume timer"}</button>
    </div>
    <div className="stage-list">
      <h1 className="hide">{label}</h1>
      <ul className="rows">{items.map(item => <li key={item.name}><span>{item.name}</span><span className="quiet">{short(item.sec)}</span></li>)}</ul>
      {children}
    </div>
    <div className="dock"><button className="go" onClick={finish}>{action}</button></div>
  </section>;
}

function Coming({ title, exercises, seconds }: { title: string; exercises: PlannedExercise[]; seconds?: number }) {
  if (!exercises.length) return null;
  return <div className="coming"><h2>{title}</h2><ol className="rows">{exercises.map((p, i) => <li key={p.exercise.id + i}><span>{p.exercise.name}</span><span className="quiet">{seconds ? `${seconds} sec` : work(p)}</span></li>)}</ol></div>;
}

export default function WorkoutPage() {
  const router = useRouter();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [history, setHistory] = useState<SessionRecord[]>([]);
  const [units, setUnits] = useState<Units>("kg");
  const [error, setError] = useState("");
  const [shortMenu, setShortMenu] = useState(false);
  const finishedRef = useRef(false);
  const wakeRef = useRef<WakeLockSentinel | null>(null);
  const sessionRef = useRef<ActiveSession | null>(null);

  useEffect(() => {
    try {
      const data = loadData();
      if (!data.active && !data.plan) { router.replace("/"); return; }
      setHistory(data.history);
      setUnits(data.prefs.units);
      const opened = data.active ? resumeSession(data.active) : createSession(data.plan!, crypto.randomUUID());
      try { const saved = saveActive(opened); sessionRef.current = saved; setSession(saved); }
      catch (e) { sessionRef.current = opened; setSession(opened); setError((e as Error).message); }
    } catch (e) { setError((e as Error).message); }
  }, [router]);

  useEffect(() => {
    const pause = () => {
      if (sessionRef.current && !finishedRef.current) {
        try { sessionRef.current = saveActive(pauseSession(sessionRef.current)); }
        catch (e) { setError((e as Error).message); }
      }
    };
    const resume = (event: PageTransitionEvent) => {
      if (!event.persisted || finishedRef.current || !sessionRef.current) return;
      try {
        const data = loadData();
        if (!data.active || data.active.id !== sessionRef.current.id) throw new Error("This workout changed in another tab. Reload to open the saved workout.");
        const saved = saveActive(resumeSession(data.active));
        sessionRef.current = saved; setSession(saved); setError("");
      } catch (e) { setError((e as Error).message); }
    };
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", resume);
    return () => { window.removeEventListener("pagehide", pause); window.removeEventListener("pageshow", resume); };
  }, []);

  useEffect(() => {
    let disposed = false;
    async function acquire() {
      try {
        if ("wakeLock" in navigator) {
          const lock = await navigator.wakeLock.request("screen");
          if (disposed) { await lock.release(); return; }
          wakeRef.current = lock;
        }
      } catch { /* Screen wake lock is optional. */ }
    }
    acquire();
    const handler = () => { if (document.visibilityState === "visible") acquire(); };
    document.addEventListener("visibilitychange", handler);
    return () => { disposed = true; document.removeEventListener("visibilitychange", handler); wakeRef.current?.release().catch(() => {}); };
  }, []);

  function change(transform: (current: ActiveSession) => ActiveSession) {
    const current = sessionRef.current;
    if (!current || finishedRef.current) return;
    const next = transform(current);
    if (next === current) return;
    sessionRef.current = next;
    setSession(next);
    try { const saved = saveActive(next); sessionRef.current = saved; setSession(saved); setError(""); }
    catch (e) { setError((e as Error).message); }
  }

  function finish(early = false) {
    const active = sessionRef.current;
    if (!active || finishedRef.current) return;
    finishedRef.current = true;
    const record = finishRecord({ ...active, endedEarly: active.endedEarly || early });
    try {
      finishWorkout(record, active.revision ?? 0);
      try { sessionStorage.setItem("showup.summary", JSON.stringify(record)); } catch { /* History remains the durable copy. */ }
      router.replace(`/summary?session=${encodeURIComponent(record.id)}`);
    } catch (e) { finishedRef.current = false; setError((e as Error).message); }
  }

  if (!session) return <main className="workout">{error ? <><p role="alert" className="alert">{error}</p><Link className="text-button" href="/">Back to SHOWUP</Link></> : <p className="quiet">Opening your workout…</p>}</main>;

  const { plan, logs, phase, exerciseIdx, setIdx, resting } = session;
  const current = plan.exercises[exerciseIdx];
  const completedSets = logs.flat().filter(log => log.done).length;
  const totalSets = plan.exercises.reduce((sum, p) => sum + p.sets, 0);
  const upcoming = resting ? nextOpenSet(plan, logs) : null;
  const next = upcoming ? plan.exercises[upcoming.exerciseIdx] : undefined;
  const previous = current ? previousPerformance(history, current.exercise, session.startedAt, session.id) : undefined;
  const hasLoggedCurrent = (logs[exerciseIdx] ?? []).some(log => log.done);

  function shorten(mode: ShortMode) { change(current => shortenSession(current, mode)); setShortMenu(false); }
  function swap() {
    change(currentSession => {
      if (currentSession.phase !== "working" || currentSession.resting || currentSession.logs[currentSession.exerciseIdx].some(log => log.done)) return currentSession;
      const nextPlan = swapExercise(currentSession.plan, currentSession.exerciseIdx);
      if (nextPlan === currentSession.plan) return currentSession;
      const nextLogs = currentSession.logs.map(row => row.slice());
      nextLogs[currentSession.exerciseIdx] = Array.from({ length: nextPlan.exercises[currentSession.exerciseIdx].sets }, emptyLog);
      return { ...currentSession, plan: nextPlan, logs: nextLogs, setIdx: 0 };
    });
  }

  function leave() {
    try { const saved = saveActive(pauseSession(sessionRef.current ?? session!)); sessionRef.current = saved; router.replace("/"); }
    catch (e) { setError((e as Error).message); }
  }
  function retry() {
    try { const saved = saveActive(sessionRef.current ?? session!); sessionRef.current = saved; setSession(saved); setError(""); }
    catch (e) { setError((e as Error).message); }
  }

  return <main className="workout" data-plate={plateFor(plan.totalMinutes)} onPointerDown={unlockSound}>
    <header className="top">
      <button className="text-button" onClick={leave}>Pause<span className="hide"> and leave</span></button>
      <span className="wordmark">{sessionLabel(plan)}</span>
      {phase !== "cooldown" ? <button className="text-button" aria-haspopup="dialog" onClick={() => setShortMenu(true)}>Shorten</button> : <span className="spacer" />}
    </header>
    <LoadBar plan={plan} logs={logs} at={phase === "working" ? upcoming ?? { exerciseIdx, setIdx } : undefined} />
    {error && <div role="alert" className="alert"><p>{error}</p><button className="text-button" onClick={retry}>Retry save</button></div>}

    {phase === "warmup" && <Stage key="warmup" label="Warm-up" seconds={plan.warmupSec} items={WARMUPS} action={plan.circuit ? "Start circuit" : "Start lifting"} onDone={() => change(advanceSession)}>
      <Coming title={plan.circuit ? `Then ${roundsOf(plan)} ${roundsOf(plan) === 1 ? "round" : "rounds"}, about ${circuitMinutes(plan)} min in all` : "Then"} exercises={plan.exercises} seconds={plan.circuit?.workSec} />
    </Stage>}

    {phase === "working" && plan.circuit && <Circuit key={totalSets} session={session}
      onWork={seconds => change(s => s.exerciseIdx === exerciseIdx && s.setIdx === setIdx ? logSet(s, { reps: 0, weight: 0, done: true, seconds }) : s)}
      onRest={() => change(s => s.resting && s.exerciseIdx === exerciseIdx && s.setIdx === setIdx ? advanceSession(s) : s)}
      onReps={reps => change(s => recordReps(s, reps))} />}

    {phase === "working" && !plan.circuit && current && (resting
      ? <Rest key={`${session.id}-${exerciseIdx}-${setIdx}`} seconds={current.restSec} title={next?.exercise.name ?? current.exercise.name}
          detail={next && upcoming ? `Set ${upcoming.setIdx + 1} of ${next.sets}, ${next.reps} ${next.exercise.id === "plank" ? "seconds" : "reps"}` : ""}
          onDone={() => change(currentSession => currentSession.phase === "working" && currentSession.resting && currentSession.exerciseIdx === exerciseIdx && currentSession.setIdx === setIdx ? advanceSession(currentSession) : currentSession)} />
      : <section className="lift" key={`${current.exercise.id}-${exerciseIdx}`}>
        <div className="lift-main">
          <h1>{current.exercise.name}</h1>
          <p className="cue">{current.exercise.cue}</p>
          {!hasLoggedCurrent && <button className="text-button swap" onClick={swap}>Swap exercise</button>}
          <SetLogger key={`${current.exercise.id}-${exerciseIdx}-${setIdx}`} planned={current} logs={logs[exerciseIdx] ?? []} currentSet={setIdx + 1} previous={previous} units={units}
            onComplete={(log: SetLog) => change(currentSession => logSet(currentSession, log))} />
        </div>
        <Coming title="Up next" exercises={plan.exercises.slice(exerciseIdx + 1)} />
      </section>)}

    {phase === "cooldown" && <Stage key="cooldown" label="Cooldown" seconds={plan.cooldownSec} items={COOLDOWNS} action="Finish" onDone={() => finish()}>
      {plan.circuit && current && logs[exerciseIdx][setIdx]?.done && countsReps(current.exercise) && <JustDid exercise={current.exercise} reps={logs[exerciseIdx][setIdx].reps} onChange={reps => change(s => recordReps(s, reps))} />}
    </Stage>}

    {shortMenu && phase !== "cooldown" && <Sheet title="Short on time?" onClose={() => setShortMenu(false)}>
      <p className="quiet">Sets you&rsquo;ve logged stay. Only what&rsquo;s left changes.</p>
      <div className="actions">
        <button onClick={() => shorten("trim")}><b>{plan.circuit ? "One fewer round" : "One fewer set each"}</b><span className="quiet">Keep every {plan.circuit ? "move" : "exercise"}</span></button>
        {!plan.circuit && <button onClick={() => shorten("main")}><b>Main lifts only</b><span className="quiet">Drop the smaller ones</span></button>}
        <button onClick={() => finish(true)}><b>Finish now</b><span className="quiet">{completedSets ? `Save ${completedSets} logged ${completedSets === 1 ? "set" : "sets"}` : "Nothing logged yet"}</span></button>
      </div>
    </Sheet>}
  </main>;
}
