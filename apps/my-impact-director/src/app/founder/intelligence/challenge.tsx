import { useEffect, useState, type ReactNode } from "react";
import {
  groups,
  campaignName,
  challengePath,
  consultationLimit,
} from "@/lib/challenge";
import type { Entry } from "@/lib/bi/challenge";
import type { Opportunity, Item } from "@/lib/bi/model";

export function Campaign({
  rows,
  request,
  render,
  update,
  prepare,
}: {
  rows: Opportunity[];
  request: (path: string) => Promise<Entry[]>;
  render: (x: Item) => ReactNode;
  update: (v: unknown) => void;
  prepare: (org: Item, p: Item, intro: string) => void;
}) {
  const [entries, set] = useState<Entry[]>(),
    [error, fail] = useState(false),
    [who, select] = useState(""),
    [intro, write] = useState("");
  useEffect(() => {
    let active = true;
    request("?challenge")
      .then((d) => {
        if (active) set(d);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [rows, request]);
  const drafts = rows.flatMap((r) =>
    r.children.filter((x) => x.kind === "draft" && x.data.campaign === "gbic"),
  );
  const contacts = rows
    .filter(
      (r) =>
        r.org.data.country === "United Kingdom" &&
        r.org.data.certification === "Certified" &&
        !r.org.blocked &&
        !drafts.some((x) => x.org === r.org.id),
    )
    .flatMap((r) =>
      r.children
        .filter(
          (p) =>
            p.kind === "person" && !p.blocked && !p.data.ended && p.data.email,
        )
        .map((p) => ({ p, org: r.org })),
    );
  const target = contacts.find((x) => x.p.id === who);
  const places = entries?.filter((e) => e.place);
  return (
    <section className="bi-panel">
      <h2>{campaignName}</h2>
      <a href="/founder/challenge">View campaign performance →</a>
      {" · "}
      <a href={challengePath}>Public dashboard →</a>
      <h3>Personal invitations · {drafts.length} / 10</h3>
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
        Marcus approves each exact email before sending. Edits reset approval.
        Record positive replies after reading them.
      </p>
      {drafts.length < 10 && (
        <div className="bi-form">
          <label>
            Certified UK B Corp and contact
            <select
              value={who}
              onChange={(e) => {
                select(e.target.value);
                write("");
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
                e.cohort === "bcorp" &&
                e.place &&
                e.domain ===
                  rows.find((r) => r.org.id === d.org)?.org.data.domain,
            )
              ? "Review completed"
              : "No verified review matched"}
          </summary>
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
        Challenge places only. Paid Founding 50 is tracked separately in Mission
        50. Costs include recorded AI usage for each report, including upgrades.
      </p>
      {error ? (
        "Review tracking unavailable. Refresh to retry."
      ) : entries ? (
        <>
          <p>
            {places?.length} verified completions ·{" "}
            {entries.filter((e) => e.paid).length} £29 upgrades ·{" "}
            {entries.filter((e) => e.booking).length} consultations booked ·{" "}
            {entries.reduce((n, e) => n + (e.feedback?.length || 0), 0)}{" "}
            feedback items
          </p>
          {entries.map((e) => (
            <article key={e.id} className="bi-item">
              <h4>
                {e.organisation || "Organisation pending"} · {e.domain} ·{" "}
                {groups[e.cohort]}
              </h4>
              <p>
                {e.place
                  ? "Challenge place " + e.place
                  : e.status || "Source expired"}{" "}
                · {e.paid ? "£29 upgrade" : "No £29 upgrade recorded"} · AI cost{" "}
                {e.cost === null ? "unavailable" : "US$" + e.cost}
                {e.partial ? " (partial)" : ""}
              </p>
              {!e.place && e.status === "complete" && (
                <button
                  onClick={() =>
                    confirm(
                      "Checked the organisation type, UK B Corp certification if applicable, website, report and eligibility for one entry?",
                    ) && update({ type: "verify", id: e.id })
                  }
                >
                  Verify {groups[e.cohort]}
                </button>
              )}
              {e.cohort === "bcorp" &&
                e.place &&
                e.place <= consultationLimit && (
                  <form
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      const slot = new FormData(ev.currentTarget).get("slot");
                      update({
                        type: "booking",
                        id: e.id,
                        slot: new Date(String(slot)).toISOString(),
                      });
                    }}
                  >
                    <label>
                      Complimentary consultation · local time{" "}
                      {e.booking && new Date(e.booking).toLocaleString("en-GB")}
                      <input name="slot" type="datetime-local" required />
                    </label>
                    <button>Record confirmed booking</button>
                    {e.booking && (
                      <button
                        type="button"
                        onClick={() =>
                          update({ type: "booking", id: e.id, slot: null })
                        }
                      >
                        Clear booking
                      </button>
                    )}
                  </form>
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
