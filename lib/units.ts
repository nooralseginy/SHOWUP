import type { Prefs } from "./types";

export type Units = Prefs["units"];
const LB_PER_KG = 2.2046226218;

/** Weights are always stored in kg. These convert only what is shown and typed. */
export const fromKg = (kg: number, units: Units): number => Math.round((units === "lb" ? kg * LB_PER_KG : kg) * 10) / 10;
/** Rounded finely enough that the same pounds always give the same stored value. */
export const toKg = (weight: number, units: Units): number => units === "lb" ? Math.round(weight / LB_PER_KG * 10000) / 10000 : weight;
export const showWeight = (kg: number, units: Units): string => String(units === "lb" ? fromKg(kg, units) : kg);
export const weightStep = (units: Units): number => units === "lb" ? 5 : 2.5;
export const UNIT_LABEL: Record<Units, string> = { lb: "Pounds", kg: "Kilograms" };
