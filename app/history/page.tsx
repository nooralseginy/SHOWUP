"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { circuitTotals, roundsDone, sessionLabel, spell } from "@/lib/circuit";
import { clearHistory, loadData } from "@/lib/storage";
import { formatSet } from "@/lib/performance";
import { durationMs } from "@/lib/session";
import { plateFor } from "@/lib/plates";
import BackupControls from "@/components/BackupControls";
import ExerciseTrends from "@/components/ExerciseTrends";
import Rack from "@/components/Rack";
import type { Units } from "@/lib/units";
import type { SessionRecord } from "@/lib/types";

export default function HistoryPage() {
  const [records, setRecords] = useState<SessionRecord[]>([]);
  const [units, setUnits] = useState<Units>("kg");
  const [now, setNow] = useState(0);
  const [all, setAll] = useState(false);
  const [error, setError] = useState("");
  function refresh() { setNow(Date.now()); try { const data = loadData(); setRecords(data.history); setUnits(data.prefs.units); setError(""); } catch (e) { setError((e as Error).message); } }
  useEffect(() => { refresh(); window.addEventListener("storage", refresh); return () => window.removeEventListener("storage", refresh); }, []);
  if (!now) return null;
  const week = records.filter(record => record.endedAt <= now && record.endedAt > now - 7 * 86400000);

  return <main className="history">
    <header className="top"><Link href="/" className="text-button">Back</Link><span className="wordmark">SHOWUP</span><span className="spacer" /></header>
    {error && <p role="alert" className="alert">{error}</p>}
    {records.length === 0 && !error ? <div className="blank"><h1>Nothing here yet</h1><p className="quiet">Log your first set and it shows up here.</p></div> : <>
      <h1><span className="hero-number">{week.length}</span>{week.length === 1 ? "session" : "sessions"} in the last 7 days</h1>
      <Rack records={records} now={now} />
      <ExerciseTrends records={records} units={units} />
      {records.length > 0 && <section><h2>Sessions</h2>
        <ul className="results">{(all ? records : records.slice(0, 10)).map(record => {
          const sets = record.logs.flat().filter(log => log.done).length, ms = durationMs(record);
          return <li key={record.id}><details>
            <summary><b><i className="dot" data-plate={plateFor(record.plan.totalMinutes)} />{sessionLabel(record.plan)}</b>
              <span className="count">{new Date(record.endedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", ...(new Date(record.endedAt).getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" }) })}</span>
              <span className="quiet">{ms < 60000 ? "Under a minute" : `${Math.floor(ms / 60000)} min`}, {record.plan.circuit ? `${roundsDone(record.plan, record.logs)} full ${roundsDone(record.plan, record.logs) === 1 ? "round" : "rounds"}` : `${sets} ${sets === 1 ? "set" : "sets"}`}, about {record.kcal} kcal{record.endedEarly ? ", shortened" : ""}</span></summary>
            <ol>{record.plan.circuit ? circuitTotals(record.plan, record.logs).map(t => <li key={t.exercise.id}><span>{t.exercise.name}</span><span className="quiet">{t.times ? `${spell(t.seconds)}${t.reps ? `, ${t.reps} reps` : ""}` : "Not reached"}</span></li>) : record.plan.exercises.map((planned, i) => <li key={`${planned.exercise.id}-${i}`} className="tall"><span>{planned.exercise.name}</span>
              <span className="quiet">{(record.logs[i] ?? []).filter(log => log.done).map(log => formatSet(log, planned.exercise, units)).join(", ") || "No sets logged"}</span></li>)}</ol>
          </details></li>;
        })}</ul>
        {!all && records.length > 10 && <button className="text-button" onClick={() => setAll(true)}>Show all {records.length} sessions</button>}
      </section>}
    </>}
    <BackupControls onRestore={refresh} />
    {records.length > 0 && <button className="text-button danger" onClick={() => {
      if (confirm("Clear saved workout history on this device? Export a backup first if you want to keep it.")) {
        try { clearHistory(); refresh(); } catch (e) { setError((e as Error).message); }
      }
    }}>Clear history</button>}
  </main>;
}
