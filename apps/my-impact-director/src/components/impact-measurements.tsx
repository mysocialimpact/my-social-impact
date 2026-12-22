import {
  definitions,
  measurementLabel,
  type Metric,
} from "@/lib/impact-definitions";
import type { Snapshot } from "@/lib/impact";
export function timestamp(date: Date) {
  return (
    new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(date) + " UTC"
  );
}
export function ImpactMeasurements({ snapshot }: { snapshot?: Snapshot }) {
  const measured = snapshot
    ? timestamp(new Date(snapshot.measured_at))
    : undefined;
  function metric(id: Metric) {
    const [name, formula, source, limitation] = definitions[id];
    return (
      <article key={id}>
        <span className="impact-value">
          {measurementLabel(snapshot?.measurements[id])}
        </span>
        <h3>{name}</h3>
        <details>
          <summary>How we count</summary>
          <p>{formula}</p>
          <dl>
            <dt>Source</dt>
            <dd>{source}</dd>
            <dt>Reporting period</dt>
            <dd>
              All retained records through{" "}
              {measured || "the first verified snapshot"}
            </dd>
            <dt>Limitation</dt>
            <dd>{limitation}</dd>
          </dl>
        </details>
      </article>
    );
  }
  return (
    <div className="impact-measures">
      <p className="impact-dateline">
        {measured ? (
          <>
            Latest verified snapshot ·{" "}
            <time dateTime={new Date(snapshot!.measured_at).toISOString()}>
              {measured}
            </time>
          </>
        ) : (
          "Awaiting the first available verified snapshot."
        )}
      </p>
      <div className="impact-numbers impact-headline-values">
        {(["organisations", "reports", "assessments", "feedback"] as const).map(
          metric,
        )}
      </div>
      <details className="impact-secondary">
        <summary>Further measures and counting rules</summary>
        <details className="impact-secondary">
          <summary>Assessment usage by framework</summary>
          <div className="impact-numbers">
            {(["claims", "excellence", "design"] as const).map(metric)}
          </div>
        </details>
        <details className="impact-secondary">
          <summary>Free snapshots, paid reviews and research</summary>
          <div className="impact-numbers">
            {(["snapshots", "paid", "research"] as const).map(metric)}
          </div>
        </details>
        <details className="impact-secondary">
          <summary>Learning and professional services</summary>
          <div className="impact-numbers">
            {(["enquiries", "engagements"] as const).map(metric)}
          </div>
        </details>
        <details className="impact-secondary">
          <summary>
            Evidence coverage
            {snapshot && snapshot.measurements.pending !== undefined
              ? ` · ${snapshot.measurements.pending} reports awaiting attribution`
              : ""}
          </summary>
          {metric("pending")}
        </details>
        <p className="impact-fine">
          These totals cover verified activity in retained records. Historical
          activity with uncertain provenance is excluded. A zero means no
          qualifying record at the time shown.
        </p>
      </details>
    </div>
  );
}
