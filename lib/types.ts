export type Focus =
  | "push"
  | "pull"
  | "legs"
  | "upper"
  | "lower"
  | "full"
  | "core"
  | "conditioning";

export type Equipment = "full" | "dumbbells" | "bodyweight";
export type Experience = "beginner" | "intermediate" | "advanced";

export type Muscle =
  | "chest"
  | "shoulders"
  | "triceps"
  | "back"
  | "biceps"
  | "quads"
  | "glutes"
  | "hamstrings"
  | "calves"
  | "core"
  | "cardio";

export interface Exercise {
  id: string;
  name: string;
  muscles: Muscle[];
  equipment: Equipment[];
  focuses: Focus[];
  tier: "primary" | "accessory";
  met: number;
  cue: string;
  defaultReps: number;
  weighted: boolean;
}

export interface PlannedExercise {
  exercise: Exercise;
  sets: number;
  reps: number;
  restSec: number;
}

export interface SetLog {
  reps: number;
  weight: number;
  done: boolean;
  /** Optional self-reported effort, 1–10. Older logs leave this unknown. */
  rpe?: number;
  /** Circuits only: time worked. Reps are then optional and may be 0. */
  seconds?: number;
}

export interface SessionPlan {
  focus: Focus;
  experience: Experience;
  equipment: Equipment;
  totalMinutes: number;
  warmupSec: number;
  cooldownSec: number;
  bodyweightKg: number;
  exercises: PlannedExercise[];
  /** Present when the session is timed rounds. Each exercise is a station and its sets are rounds. */
  circuit?: { workSec: number; restSec: number; roundRestSec: number };
  createdAt: number;
}

export interface SessionRecord {
  id: string;
  plan: SessionPlan;
  logs: SetLog[][];
  startedAt: number;
  endedAt: number;
  kcal: number;
  endedEarly?: boolean;
  activeMs?: number;
}

export interface ActiveSession {
  id: string;
  revision?: number;
  plan: SessionPlan;
  logs: SetLog[][];
  startedAt: number;
  phase: "warmup" | "working" | "cooldown";
  exerciseIdx: number;
  setIdx: number;
  resting: boolean;
  endedEarly?: boolean;
  pausedAt?: number;
  pausedMs?: number;
}

export interface Prefs {
  bodyweightKg: number;
  units: "kg" | "lb";
}
