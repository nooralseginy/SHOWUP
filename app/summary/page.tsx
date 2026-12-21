"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import LoadBar from "@/components/LoadBar";
import { plateFor } from "@/lib/plates";
import { circuitTotals, roundsDone, sessionLabel, spell } from "@/lib/circuit";
import type { SessionRecord } from "@/lib/types";
import { loadData } from "@/lib/storage";
import { fromKg, type Units } from "@/lib/units";
import { isRecord } from "@/lib/data";
import { formatSet, topSet, previousPerformance } from "@/lib/performance";
import { durationMs } from "@/lib/session";

export default function SummaryPage() {
  const router = useRouter();
  const [record, setRecord] = useState<SessionRecord | null>(null);
  const [units, setUnits] = useState<Units>("kg");
  const [history, setHistory] = useState<SessionRecord[]>([]);

  useEffect(() => {
    try {
      const data = loadData(), records = data.history;
      setUnits(data.prefs.units);
      setHistory(records);
      const id = new URLSearchParams(window.location.search).get("session");
      const saved = id ? records.find(item => item.id === id) : undefined;
      if (saved) { setRecord(saved); return; }
      const raw = sessionStorage.getItem("showup.summary");
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (isRecord(parsed)) setRecord(parsed);
      else router.replace("/history");
    } catch {
      router.replace("/history");
    }
  }, [router]);

  if (!record) return null;

  const minutes = Math.floor(durationMs(record) / 60000);
  const sets = record.logs.flat().filter(l => l.done);
  const reps = sets.reduce((a, l) => a + l.reps, 0);
  const volume = sets.reduce((a, l) => a + l.reps * l.weight, 0);
  const totals = record.plan.circuit ? circuitTotals(record.plan, record.logs) : null, rounds = totals ? roundsDone(record.plan, record.logs) : 0;
  const worked = totals?.reduce((a, t) => a + t.seconds, 0) ?? 0;
  const stats: [string, string][] = totals ? [
    [String(rounds), rounds === 1 ? "full round" : "full rounds"], [`${Math.floor(worked / 60)}:${String(worked % 60).padStart(2, "0")}`, "working"],
    ...(reps ? [[reps.toLocaleString(), "reps"] as [string, string]] : []), [record.kcal.toLocaleString(), "kcal, estimated"],
  ] : [
    [String(sets.length), sets.length === 1 ? "set" : "sets"], [reps.toLocaleString(), "reps"],
    [Math.round(fromKg(volume, units)).toLocaleString(), `${units} lifted`], [record.kcal.toLocaleString(), "kcal, estimated"],
  ];

  return (
    <main className="summary" data-plate={plateFor(record.plan.totalMinutes)}>
      <header className="top"><span className="wordmark">SHOWUP</span><Link className="text-button" href="/history">History</Link></header>
      <LoadBar plan={record.plan} logs={record.logs} large />
      <h1>You showed up.</h1>
      <p className="lede">{sessionLabel(record.plan)}, {minutes < 1 ? "in under a minute" : `${minutes} ${minutes === 1 ? "minute" : "minutes"}`}{record.endedEarly ? ", shortened" : ""}.</p>
      <dl className="stats">{stats.map(([value, label]) => <div key={label}><dd>{value}</dd><dt>{label}</dt></div>)}</dl>

      <ul className="results">
        {totals?.map(t => <li key={t.exercise.id}><div className="empty-row"><b>{t.exercise.name}</b><span className="count">{t.times ? spell(t.seconds) : "Not reached"}</span>
          {t.times > 0 && <span className="quiet">{t.times} {t.times === 1 ? "time" : "times"}{t.reps ? `, ${t.reps} reps` : ""}</span>}</div></li>)}
        {!totals && record.plan.exercises.map((p, i) => {
          const completed = (record.logs[i] ?? []).filter(s => s.done);
          const best = topSet(completed, p.exercise.weighted);
          const previous = previousPerformance(history, p.exercise, record.startedAt, record.id);
          const head = <><b>{p.exercise.name}</b><span className="count">{completed.length} of {p.sets}</span>
            <span className="quiet">{best ? `Best set ${formatSet(best, p.exercise, units)}` : "No sets logged"}{previous ? `. Last time ${formatSet(previous.top, p.exercise, units)}` : ""}</span></>;
          return <li key={p.exercise.id + i}>{completed.length ? <details><summary>{head}</summary>
            <ol>{completed.map((log, index) => <li key={index}><span>Set {index + 1}</span><span>{formatSet(log, p.exercise, units)}</span></li>)}</ol>
          </details> : <div className="empty-row">{head}</div>}</li>;
        })}
      </ul>
      <div className="dock"><Link href="/" className="go">Done</Link></div>
    </main>
  );
}
