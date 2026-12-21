/** Planned time is shown as a weight plate, using competition plate colours. */
export const TIMES = [15, 30, 45, 60] as const;
export type PlateTime = (typeof TIMES)[number];

/** Older or imported plans may have any length, so use the closest plate. */
export function plateFor(minutes: number): PlateTime {
  return TIMES.reduce<PlateTime>((best, t) => (Math.abs(t - minutes) < Math.abs(best - minutes) ? t : best), TIMES[0]);
}
