import { plateFor, TIMES } from "@/lib/plates";
import type { SessionRecord } from "@/lib/types";

const WEEKS = 8, DAY = 86400000;

/** Eight weeks of training: one plate per session, coloured by its planned time. */
export default function Rack({ records, now }: { records: SessionRecord[]; now: number }) {
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const end = now - (WEEKS - 1 - i) * 7 * DAY;
    return records.filter(r => r.endedAt <= end && r.endedAt > end - 7 * DAY).sort((a, b) => a.endedAt - b.endedAt);
  });
  if (!weeks.some(week => week.length)) return null;
  const used = TIMES.filter(t => weeks.flat().some(r => plateFor(r.plan.totalMinutes) === t));
  return <figure className="rack">
    <div className="rack-weeks" role="img" aria-label={`Sessions per week, oldest first: ${weeks.map(w => w.length).join(", ")}`}>
      {weeks.map((week, i) => <div key={i}>{week.map(r => <i key={r.id} data-plate={plateFor(r.plan.totalMinutes)} />)}</div>)}
    </div>
    <figcaption><span>8 weeks</span><span className="key">{used.map(t => <span key={t}><i data-plate={t} />{t} min</span>)}</span></figcaption>
  </figure>;
}
