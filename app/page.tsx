"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Choices from "@/components/Choices";
import PlateDial from "@/components/PlateDial";
import Sheet from "@/components/Sheet";
import Stepper from "@/components/Stepper";
import { generatePlan, FOCUS_LABEL, EXPERIENCE_LABEL, EQUIPMENT_LABEL } from "@/lib/generator";
import { plateFor, TIMES, type PlateTime } from "@/lib/plates";
import { beginWorkout, isFirstVisit, loadData, savePrefs } from "@/lib/storage";
import { showWeight, toKg, UNIT_LABEL, type Units } from "@/lib/units";
import type { ActiveSession, Equipment, Experience, Focus } from "@/lib/types";

const FOCUS_OPTIONS: Focus[] = ["push", "pull", "legs", "upper", "lower", "full", "core", "conditioning"];
const EXPERIENCE_OPTIONS: Experience[] = ["beginner", "intermediate", "advanced"];
const EQUIPMENT_OPTIONS: Equipment[] = ["full", "dumbbells", "bodyweight"];
const SHORT_FOCUS: Record<Focus, string> = { ...FOCUS_LABEL, upper: "Upper", lower: "Lower", full: "Full body" };

export default function Home() {
  const router = useRouter();
  const [focus, setFocus] = useState<Focus>("push");
  const [time, setTime] = useState<PlateTime>(30);
  const [spins, setSpins] = useState(0);
  const [experience, setExperience] = useState<Experience>("intermediate");
  const [equipment, setEquipment] = useState<Equipment>("full");
  const [units, setUnits] = useState<Units>("kg");
  const [bodyweight, setBodyweight] = useState("75");
  const [setup, setSetup] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState<ActiveSession | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const data = loadData();
      // Anyone with saved data keeps their setting; new visitors in the US start in pounds.
      const start: Units = isFirstVisit() && /-US$/.test(navigator.language) ? "lb" : data.prefs.units;
      setUnits(start);
      setBodyweight(start === data.prefs.units ? showWeight(data.prefs.bodyweightKg, start) : "165");
      setActive(data.active);
      // Start from the setup used last time instead of asking again.
      const last = data.active?.plan ?? data.history[0]?.plan;
      if (last) { setTime(plateFor(last.totalMinutes)); setExperience(last.experience); setEquipment(last.equipment); }
    } catch (e) { setError((e as Error).message); }
    setLoaded(true);
  }, []);

  const bodyweightKg = () => bodyweight.trim() === "" ? NaN : toKg(Number(bodyweight), units);
  const usable = (kg: number) => Number.isFinite(kg) && kg > 0 && kg <= 10000;

  function changeUnits(next: Units) {
    if (next === units) return;
    const kg = usable(bodyweightKg()) ? bodyweightKg() : 75;
    try { savePrefs({ bodyweightKg: kg, units: next }); setUnits(next); setBodyweight(String(Math.round(Number(showWeight(kg, next))))); setError(""); }
    catch (e) { setError((e as Error).message); }
  }

  function start() {
    try {
      const kg = bodyweightKg();
      if (!usable(kg)) throw new Error("Enter a valid bodyweight to start.");
      const plan = generatePlan({ focus, experience, equipment, totalMinutes: time, bodyweightKg: kg });
      beginWorkout(plan, { bodyweightKg: kg, units });
      router.push("/workout");
    } catch (e) { setError((e as Error).message); }
  }

  function surprise() {
    setFocus(FOCUS_OPTIONS[Math.floor(Math.random() * FOCUS_OPTIONS.length)]);
    setTime(TIMES[Math.floor(Math.random() * TIMES.length)]);
    setSpins(n => n + 1);
  }

  if (!loaded) return null;
  const logged = active?.logs.flat().filter(log => log.done).length ?? 0;

  return (
    <main className="home" data-plate={time}>
      <header className="top">
        <span className="wordmark">SHOWUP</span>
        <Link className="text-button" href="/history">History</Link>
      </header>

      <h1>How long have you got?</h1>
      <PlateDial value={time} onChange={setTime} spins={spins} />

      <div className="home-choices">
        {error && <p role="alert" className="alert">{error}</p>}
        <Choices label="Focus" className="focus" options={FOCUS_OPTIONS} names={SHORT_FOCUS} value={focus} onChange={setFocus} />
        <div className="setup-line">
          <button className="text-button" onClick={() => setSetup(true)} aria-haspopup="dialog">
            {EXPERIENCE_LABEL[experience]}, {EQUIPMENT_LABEL[equipment].toLowerCase()}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
          </button>
          <button className="text-button" onClick={surprise}>Surprise me</button>
        </div>
        {active ? <div className="resume">
          <Link className="go" href="/workout">Resume {SHORT_FOCUS[active.plan.focus].toLowerCase()} workout</Link>
          <button className="text-button center" onClick={start}>{logged ? `Start this one instead and save your ${logged} logged ${logged === 1 ? "set" : "sets"}` : "Start this one instead"}</button>
        </div> : <button className="go" onClick={start}>Show up</button>}
      </div>

      {setup && <Sheet title="Your setup" onClose={() => setSetup(false)}>
        <h3>Experience</h3>
        <Choices label="Experience" options={EXPERIENCE_OPTIONS} names={EXPERIENCE_LABEL} value={experience} onChange={setExperience} />
        <h3>Equipment</h3>
        <Choices label="Equipment" options={EQUIPMENT_OPTIONS} names={{ ...EQUIPMENT_LABEL, dumbbells: "Dumbbells" }} value={equipment} onChange={setEquipment} />
        <h3>Weights</h3>
        <Choices label="Weights" options={["lb", "kg"] as const} names={UNIT_LABEL} value={units} onChange={changeUnits} />
        <h3>Your bodyweight</h3>
        <Stepper small label={`${units}, used to estimate calories`} value={bodyweight} onChange={setBodyweight} step={1} min={1} max={10000} start={units === "lb" ? 165 : 75} decimal />
      </Sheet>}
    </main>
  );
}
