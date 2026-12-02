import Link from "next/link";
import { requireFounderPage } from "@/lib/founder-page";
import { impactDiagnostics } from "@/lib/impact";
import {
  sectors,
  metricIds,
  definitions,
  type Metric,
} from "@/lib/impact-definitions";
import {
  ImpactMeasurements,
  timestamp,
} from "@/components/impact-measurements";
import {
  FounderNav,
  FounderForm,
  Field,
  Choice,
  EvidenceTable,
} from "@/components/founder-impact-ui";
import "../../impact/impact.css";
export default async function FounderImpact() {
  await requireFounderPage("/founder/impact");
  const d = await impactDiagnostics(),
    snapshot = d.history[0];
  return (
    <div className="impact-workspace">
      <FounderNav />
      <h1>Impact in evidence.</h1>
      <Link href="/impact">Preview public Impact page →</Link>
      <section>
        <h2>Published measurements</h2>
        <ImpactMeasurements snapshot={snapshot} />
        <p>
          Daily refresh at 00:15 UTC.{" "}
          {d.health
            ? `Latest attempt · ${d.health.action.endsWith("failed") ? "Failed" : "Succeeded"} · ${timestamp(d.health.created_at)}`
            : "Awaiting first refresh."}{" "}
          {snapshot &&
            Date.now() - new Date(snapshot.measured_at).getTime() >
              26 * 3600000 &&
            "The scheduled refresh is overdue."}
        </p>
        <FounderForm action="refresh" submit="Refresh from source records" />
      </section>
      <section>
        <h2>Attribution and data quality</h2>
        <p>
          Only screened canonical customers with an evidenced independent
          organisation qualify. Unclassified, Founder and test activity is
          excluded.{" "}
          <Link href="/founder/people">Inspect underlying records →</Link>
        </p>
        <EvidenceTable
          columns={["Report attribution", "Retained reports"]}
          rows={d.origins.map((v) => [v.origin, v.reports])}
          empty="No retained reports."
        />
        <h3>Completed reports by intake channel</h3>
        <p>
          Counts one report per screened customer account and distinct document
          once at least one assessment is complete. Historical entries without a
          verified intake channel remain unattributed. This is separate from
          research consent.
        </p>
        <EvidenceTable
          columns={["Entry channel", "Completed reports"]}
          rows={d.completedReportChannels.map((v) => [
            v.channel === "sorp2026"
              ? "SORP 2026"
              : v.channel === "my-impact-director"
                ? "My Impact Director"
                : "Unattributed",
            v.reports,
          ])}
          empty="No eligible completed reports."
        />
        <h3>Completed assessments by framework</h3>
        <EvidenceTable
          columns={["Framework", "Assessment version", "Included"]}
          rows={d.versions.map((v) => [v.framework, v.version, v.count])}
          empty="No eligible completed assessments."
        />
      </section>
      <section>
        <h2>Benchmark readiness</h2>
        <p>
          {d.coverage.granted} of {d.coverage.total} eligible customer reports
          have current research permission. Readiness is recalculated from
          current permissions. All cohorts remain private pending disclosure
          review.
        </p>
        <EvidenceTable
          columns={["Sector", "Basis", "Independent organisations"]}
          rows={d.sectors.map((v) => [v.sector, v.basis, v.count])}
          empty="No evidenced sector classifications."
        />
        <EvidenceTable
          columns={[
            "Sector",
            "Basis",
            "Framework",
            "Assessment version",
            "Methodology",
            "Period",
            "Report type",
            "Reports",
            "Organisations",
            "Distinct files",
            "Publication",
          ]}
          rows={d.cohorts.map((v) =>
            [
              "sector",
              "basis",
              "framework",
              "version",
              "methodology",
              "reporting_period",
              "report_type",
              "reports",
              "organisations",
              "documents",
              "publication",
            ].map((k) => v[k]),
          )}
          empty="No comparable, consented cohorts yet."
        />
      </section>
      <section>
        <h2>Verify underlying evidence</h2>
        <p>
          Use an existing organisation reference across linked accounts. Record
          the evidence supporting each decision. Refresh the snapshot after
          corrections.
        </p>
        <details>
          <summary>Independent organisation membership</summary>
          <FounderForm action="membership" submit="Record membership decision">
            <Field name="account" label="Canonical screened customer ID" />
            <Field name="org" label="Stable organisation reference" />
            <Choice
              name="decision"
              label="Decision"
              values={["verify", "remove"]}
            />
            <Field name="evidence" label="Evidence reference and reason" />
          </FounderForm>
        </details>
        <details>
          <summary>Organisation classifications</summary>
          <FounderForm action="sector" submit="Save classification">
            <Field name="org" label="Organisation reference" />
            <Choice name="sector" label="Category" values={sectors} />
            <Choice
              name="basis"
              label="Evidence status"
              values={["Self-declared", "Verified", "Remove"]}
            />
            <Field
              name="evidence"
              label="Evidence reference, including certification evidence for verified B Corps"
            />
          </FounderForm>
        </details>
        <details>
          <summary>Verify a report’s subject and type</summary>
          <FounderForm action="subject" submit="Save report context">
            <Field name="report" label="Report ID" />
            <Field name="org" label="Verified subject organisation reference" />
            <Field name="type" label="Report type" />
            <Field
              optional
              name="region"
              label="Country or region, if appropriately collected"
            />
            <Field
              optional
              name="size"
              label="Organisation size band, if known"
            />
            <Field name="evidence" label="Evidence reference" />
          </FounderForm>
        </details>
      </section>
      <section>
        <h2>Measurement history</h2>
        <EvidenceTable
          columns={[
            "Snapshot, UTC",
            ...metricIds.map((k) => definitions[k][0]),
          ]}
          rows={d.history.map((h) => [
            timestamp(h.measured_at),
            ...metricIds.map((k) => h.measurements[k]),
          ])}
          empty="History begins with the first successful snapshot."
        />
      </section>
      <section>
        <h2>Evidence, targets and next actions</h2>
        {d.notes.map((n, i) => (
          <article key={i}>
            <h3>{definitions[n.metric as Metric]?.[0] || n.metric}</h3>
            <p>
              {n.evidence} · {n.limitation}
            </p>
            <p>
              {n.responsible} · {n.next_action}
              {n.proposed_target !== null &&
                ` · Progress ${snapshot?.measurements[n.metric as Metric] ?? "unmeasured"} of ${n.proposed_target} proposed`}
            </p>
          </article>
        ))}
        <details>
          <summary>Add an evidence or data-quality review</summary>
          <FounderForm action="note" submit="Record review">
            <Choice
              name="metric"
              label="Measure"
              values={[...metricIds, "follow-up", "collaboration"]}
            />
            <Field name="evidence" label="Evidence reference and review note" />
            <Field name="limitation" label="Limitations and attribution" />
            <Field name="responsible" label="Responsible person" />
            <Field name="next" label="Next action" />
            <Field
              optional
              type="number"
              name="target"
              label="Optional proposed target"
            />
            <Field
              optional
              name="baseline"
              label="Baseline assessment ID for a comparison"
            />
            <Field optional name="follow" label="Follow-up assessment ID" />
          </FounderForm>
        </details>
      </section>
    </div>
  );
}
