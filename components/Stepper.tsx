"use client";

import { useId } from "react";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  step: number;
  min: number;
  max: number;
  /** Where an empty field starts when + or − is pressed. */
  start?: number;
  placeholder?: string;
  decimal?: boolean;
  small?: boolean;
  /** Land on whole steps, so 132.3 goes to 135 rather than 137.3. */
  snap?: boolean;
  /** What the arrows and browser validation accept; the buttons move by `step`. */
  accepts?: number | "any";
}

/** Thumb-sized − and + around a number you can also type into. */
export default function Stepper({ label, value, onChange, step, min, max, start = min, placeholder, decimal, small, snap, accepts = "any" }: Props) {
  const id = useId();
  function nudge(by: number) {
    const now = value.trim() === "" ? NaN : Number(value);
    const next = !Number.isFinite(now) ? start : !snap ? now + by
      : by > 0 ? (Math.floor(now / step + 1e-6) + 1) * step : (Math.ceil(now / step - 1e-6) - 1) * step;
    onChange(String(Math.round(Math.min(max, Math.max(min, next)) * 100) / 100));
  }
  return (
    <div className={`stepper${small ? " small" : ""}`}>
      <button type="button" onClick={() => nudge(-step)} aria-label={`Less: ${label}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg></button>
      <div>
        <input id={id} type="number" inputMode={decimal ? "decimal" : "numeric"} min={min} max={max} step={accepts} value={value} placeholder={placeholder}
          onChange={event => onChange(event.target.value)} onFocus={event => event.target.select()} />
        <label htmlFor={id}>{label}</label>
      </div>
      <button type="button" onClick={() => nudge(step)} aria-label={`More: ${label}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg></button>
    </div>
  );
}
