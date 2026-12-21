"use client";

/** One-of-many buttons. */
export default function Choices<T extends string>({ label, options, names, value, onChange, className = "" }: {
  label: string; options: readonly T[]; names: Record<T, string>; value: T; onChange: (value: T) => void; className?: string;
}) {
  return (
    <div className={`choices ${className}`} role="group" aria-label={label}>
      {options.map(option => <button type="button" key={option} aria-pressed={option === value} onClick={() => onChange(option)}>{names[option]}</button>)}
    </div>
  );
}
