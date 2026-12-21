import { accessibleImpactReport } from "@/lib/bi/reports";
import { useEffect, useState, type ReactNode } from "react";
import {
  regions,
  type Region,
  countries,
  countryLabel,
} from "@/lib/challenge-regions";
import { groups } from "@/lib/challenge";
import type { Entry } from "@/lib/bi/challenge";
import type { Opportunity, Item } from "@/lib/bi/model";

export function Campaign({
  region,
  rows,
  request,
  render,
  update,
  prepare,
}: {
  region: Region;
  rows: Opportunity[];
  request: (path: string) => Promise<Entry[]>;
  render: (x: Item) => ReactNode;
  update: (v: unknown) => void;
  prepare: (org: Item, p: Item, intro: string) => void;
}) {
  const africa = region === "africa",
    campaign = regions[region];
  const [entries, set] = useState<Entry[]>(),
    [error, fail] = useState(false),
    [who, select] = useState(""),
    [intro, write] = useState("");
  useEffect(() => {
    let active = true;
    request("?challenge&region=" + region)
      .then((d) => {
        if (active) set(d);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [rows, request, region]);
  const drafts = rows.flatMap((r) =>
    r.children.filter(
      (x) => x.kind === "draft" && x.data.campaign === campaign.campaign,
    ),
  );
  const contacts = rows
    .filter(
      (r) =>
        countries[region].includes(countryLabel(r.org.data.country)) &&
        (africa || r.org.data.certification === "Certified") &&
        !r.org.blocked &&
        !drafts.some((x) => x.org === r.org.id),
    )
    .map((r) => ({
      row: r,
      report: r.reports.find((x) => accessibleImpactReport(x.data)),
    }))
    .sort(
      (a, b) =>
        Number(!!b.report) - Number(!!a.report) || b.row.score - a.row.score,
    )
    .flatMap(({ row: r, report }) =>
      r.children
        .filter(
          (p) =>
            p.kind === "person" && !p.blocked && !p.data.ended && p.data.email,
        )
        .map((p) => ({ p, org: r.org, report })),
    );
  const target = contacts.find((x) => x.p.id === who);
  const places = entries?.filter((e) => e.place);
  return (
    <section className="bi-panel">
      <h2>{campaign.name}</h2>
      <a href={"/founder/challenge?region=" + region}>Campaign performance →</a>
      {" · "}
      <a href={campaign.path}>Landing page →</a>
      {" · "}
      <a
        href={
          "/founder/intelligence?view=challenge&region=" +
          (africa ? "uk" : "africa")
        }
      >
        Switch to {africa ? "UK" : "Africa"} →
      </a>
      <h3>
        Personal invitations · {drafts.length}
        {!africa && " / 10"}
      </h3>
      <p>
        {
          drafts.filter(
            (d) => d.data.approved && d.data.stage !== "Draft prepared",
          ).length
        }{" "}
        approved · {drafts.filter((d) => d.data.sent).length} sent ·{" "}
        {drafts.filter((d) => d.data.positive).length} positive responses
      </p>
      <p>
        {africa
          ? "Focus on local partnerships and sponsorship. Log the relationship, next action and outcome on the organisation record."
          : "Sending stays locked until Marcus has approved all ten exact messages and recipients. Approval never sends an email. Every send still requires the organisation’s permission and contact checks."}{" "}
        Edits reset approval. Record positive replies after reading them.
      </p>
      {(africa || drafts.length < 10) && (
        <div className="bi-form">
          <label>
            {africa
              ? "African organisation and contact"
              : "Certified UK B Corp and contact"}
            <select
              value={who}
              onChange={(e) => {
                select(e.target.value);
                const picked = contacts.find(
                  (contact) => contact.p.id === e.target.value,
                );
                const report = picked?.report?.data;
                write(
                  report && picked
                    ? "Hi " +
                        picked.p.data.name.split(" ")[0] +
                        ",\n\nI came across " +
                        report.name +
                        (report.period ? " (" + report.period + ")" : "") +
                        "."
                    : "",
                );
              }}
            >
              <option value="">Choose from the directory</option>
              {contacts.map(({ org, p }) => (
                <option key={p.id} value={p.id}>
                  {org.data.name} · {p.data.name}
                </option>
              ))}
            </select>
          </label>
          {target && (
            <>
              <label>
                Personal introduction for {target.org.data.name}
                <textarea
                  rows={4}
                  placeholder="Mention something specific you’ve read in their report."
                  value={intro}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
              <button
                disabled={!intro.trim()}
                onClick={() =>
                  prepare(
                    target.org,
                    target.p,
                    "Hi " +
                      target.p.data.name.split(" ")[0] +
                      ",\n\n" +
                      intro.trim(),
                  )
                }
              >
                Preview full draft
              </button>
            </>
          )}
        </div>
      )}
      {drafts.map((d) => (
        <details key={d.id}>
          <summary>
            {rows.find((r) => r.org.id === d.org)?.org.data.name} ·{" "}
            {d.data.stage}
            {d.data.positive ? " · Positive response" : ""} ·{" "}
            {entries?.some(
              (e) =>
                e.place &&
                e.domain ===
                  rows.find((r) => r.org.id === d.org)?.org.data.domain,
            )
              ? "Review completed"
              : "No verified review matched"}
          </summary>
          <p>
            {rows.find((r) => r.org.id === d.org)?.ready
              ? "Contact checks complete"
              : "Check outreach permissions before sending."}
          </p>
          {d.evidence.body?.source?.startsWith("https://") && (
            <a href={d.evidence.body.source} target="_blank" rel="noreferrer">
              Source report ↗
            </a>
          )}
          {render(d)}
          {d.data.sent && (
            <button
              onClick={() =>
                update({
                  type: "positive",
                  id: d.id,
                  positive: !d.data.positive,
                })
              }
            >
              {d.data.positive
                ? "Undo positive response"
                : "Record positive response"}
            </button>
          )}
        </details>
      ))}
      <h3>Reviews and consultations</h3>
      <p>
        Meetings are included for the first 50 eligible organisations to buy
        Ultimate AI for £29 across the site. Only confirmed calendar bookings
        for challenge upgrades appear here. Costs include recorded AI usage for
        each report, including upgrades.
      </p>
      {error ? (
        "Review tracking unavailable. Refresh to retry."
      ) : entries ? (
        <>
          <p>
            {places?.length} verified completions ·{" "}
            {entries.filter((e) => e.paid).length} £29 upgrades ·{" "}
            {entries.filter((e) => e.founding_place).length} Founding 50 places
            · {entries.filter((e) => e.booked).length} meetings booked ·{" "}
            {entries.reduce((n, e) => n + (e.feedback?.length || 0), 0)}{" "}
            feedback items
          </p>
          {entries.map((e) => (
            <article key={e.id} className="bi-item">
              <h4>
                {e.organisation || "Organisation pending"} · {e.domain} ·{" "}
                {e.country} · {e.types.map((k) => groups[k]).join(" + ")}
              </h4>
              <p>
                {e.place
                  ? "Verified in benchmark"
                  : e.status || "Source expired"}{" "}
                · {e.paid ? "£29 upgrade" : "No £29 upgrade recorded"} · AI cost{" "}
                {e.cost === null ? "unavailable" : "US$" + e.cost}
                {e.partial ? " (partial)" : ""}
              </p>
              <p>
                Organisation · {e.declared} · {e.version} ·{" "}
                {e.contribute
                  ? "Anonymous benchmarking"
                  : "Excluded from averages"}
              </p>
              {!e.place && e.status === "complete" && (
                <button
                  onClick={() =>
                    confirm(
                      "Checked the organisation type, country, B Corp certification if applicable, website, report and eligibility for one entry?",
                    ) && update({ type: "verify", id: e.id })
                  }
                >
                  Verify {groups[e.cohort]}
                </button>
              )}
              {e.founding_place && (
                <p>
                  Founding 50 place {e.founding_place} ·{" "}
                  {e.booked ? "Meeting booked" : "No confirmed booking"}
                </p>
              )}
              {e.feedback?.map((f, i) => (
                <p key={i}>
                  Feedback {f.rating && f.rating + "/5"} · {f.comment}
                </p>
              ))}
            </article>
          ))}
        </>
      ) : (
        "Loading reviews…"
      )}
    </section>
  );
}
