import { libraryStatuses } from "@/lib/assessment-library-labels";
import type { LibraryEntry } from "@/lib/founder-assessment-library";

const date = (raw: string) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(raw));
export function LibraryDates({
  uploaded,
  assessed,
  period,
}: {
  uploaded: string;
  assessed: string;
  period: string | null;
}) {
  return (
    <small>
      {period && `Reporting period ${period} · `}Uploaded {date(uploaded)} ·
      Assessed {date(assessed)}
    </small>
  );
}
export function LibraryStatus({ status }: { status: LibraryEntry["status"] }) {
  return (
    <span className="founder-library-status" data-state={status}>
      {libraryStatuses[status]}
    </span>
  );
}
const formats = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });
export const libraryScore = (score: number | string | null | undefined) =>
  score == null ? "—" : formats.format(Number(score));
export function LibraryScores({ scores }: { scores: LibraryEntry["scores"] }) {
  const cells = [
    ["excellence", "Excellence"],
    ["claims", "Claims Code"],
    ["report", "Design Review"],
  ] as const;
  return (
    <dl className="founder-library-scores">
      {cells.map(([key, label]) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>{libraryScore(scores[key])}</dd>
        </div>
      ))}
    </dl>
  );
}
export function libraryDuration(ms: string | null) {
  if (ms == null) return "Time unavailable";
  const seconds = Math.max(0, Math.round(Number(ms) / 1000));
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}
export function libraryCost(cost: string | null) {
  return cost == null ? "Cost unavailable" : `$${Number(cost).toFixed(3)}`;
}
export function LibraryMeasures({
  models,
  reasoning,
  cost,
  duration,
  human,
}: Pick<LibraryEntry, "models" | "reasoning" | "cost" | "duration" | "human">) {
  return (
    <>
      <small>
        {models.length ? models.join(", ") : "Model unavailable"}
        {reasoning.length ? ` · ${reasoning.join(", ")}` : ""}
      </small>
      <small>
        {libraryCost(cost)} · {libraryDuration(duration)}
        {human ? ` · Human review ${human.toLowerCase()}` : ""}
      </small>
    </>
  );
}
