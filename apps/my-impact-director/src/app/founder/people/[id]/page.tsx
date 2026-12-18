import { FollowupEditor, FollowupDraft } from "@/components/followup-editor";
import { relationship } from "@/lib/founder-engagement";
import { engagementTime } from "@/lib/engagement-options";
import Link from "next/link";
import { notFound } from "next/navigation";
import { founderProfile } from "@/lib/founder-data";
import { requireFounderPage } from "@/lib/founder-page";
import { crmDate, crmMoney } from "@/lib/founder-format";
import { REVIEW_ORDER, frameworkNames } from "@/lib/rubric";
import {
  FounderNote,
  ProfileSource,
} from "@/components/founder-profile-actions";
import { displayScore } from "@/lib/publication";
export const metadata = { title: "Client profile · Founder Dashboard" };
type Assessment = {
  id: string;
  framework: string;
  status: string;
  error: string | null;
  updated: string;
  allowed: boolean;
  legacy_frameworks?: string[];
  origin: string | null;
  scores: Record<string, number | null>;
};
export default async function Profile({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    actor = await requireFounderPage(
      "/founder/people/" + encodeURIComponent(id),
    ),
    data = await founderProfile(id);
  if (!data) notFound();
  const followup = await relationship(id);
  const {
    person: p,
    reports,
    history,
    enquiries,
    payments,
    notes,
    contacts,
  } = data;
  return (
    <div className="crm">
      <header className="crm-head" id="overview">
        <Link href="/founder/people">← People &amp; Clients</Link>
        <h1>{String(p.name || "Unnamed account")}</h1>
        <p>
          {String(p.organisation || "Organisation not supplied")} ·{" "}
          {String(p.account_class)}
        </p>
      </header>
      <div className="crm-content">
        <div className="crm-summary">
          {[
            ["Registered", crmDate(p.created_at)],
            ["Last active", crmDate(p.last_seen)],
            ["Sign-in", p.last_auth_method || "Not recorded"],
            ["Primary email", p.email || "Not supplied"],
            [
              "Email ownership",
              p.email_verified_at ? "Verified" : "Unverified",
            ],
            ["Uploads", p.reports],
            ["Completed assessments", p.assessments],
            ["Enquiries", p.enquiries],
            ["Live payments", p.payments],
          ].map(([k, v]) => (
            <div key={String(k)}>
              <small>{String(k)}</small>
              <strong>{String(v)}</strong>
            </div>
          ))}
        </div>
        {!!contacts.length && (
          <p>
            Verified contact addresses ·{" "}
            {contacts.map((c) => String(c.email)).join(", ")}
          </p>
        )}
        {followup && <FollowupEditor record={followup} />}
        <section>
          <h2>
            Report library <small>{reports.length}</small>
          </h2>
          {!reports.length && <p>No associated reports.</p>}
          {reports.map((r) => {
            const own = r.owner === actor.id,
              assessments = r.assessments as Assessment[],
              root = r.root_id;
            return (
              <details
                className="crm-report"
                key={String(r.id)}
                id={"report-" + r.id}
              >
                <summary>
                  <strong>{String(r.title)}</strong>
                  <span>
                    {String(r.organisation || "Organisation unavailable")} ·{" "}
                    {String(r.reporting_period || "Period unavailable")} ·{" "}
                    {crmDate(r.created_at)}
                  </span>
                </summary>
                <p>
                  Upload origin · {String(r.origin || "Unclassified")}{" "}
                  {r.owner !== id && " · Saved to this account"}
                </p>
                {r.available && root && (own || r.founder_source_consent) ? (
                  <ProfileSource
                    url={
                      own
                        ? "/api/reviews/" + root + "/source"
                        : "/api/founder/source/" + r.id
                    }
                  />
                ) : (
                  <p>
                    {r.available
                      ? "Original PDF requires separate permission from its owner."
                      : "Document access has expired."}
                  </p>
                )}
                {REVIEW_ORDER.map((f) => {
                  const a =
                      assessments.find((a) => a.framework === f) ||
                      assessments.find((a) => a.legacy_frameworks?.includes(f)),
                    score = displayScore(a?.scores?.[f] ?? null);
                  return (
                    <div className="crm-assessment" key={f}>
                      <strong>{frameworkNames[f]}</strong>
                      <span>
                        {a?.status || "Not started"}{" "}
                        {a?.status === "complete" && " · " + crmDate(a.updated)}{" "}
                        {score &&
                          " · " + score.percent + "/100 · " + score.label}{" "}
                        {a?.error && " · " + a.error}
                      </span>
                      {a && !!r.available && (
                        <Link href={"/founder/engagement/" + a.id}>
                          Assessment and follow-up →
                        </Link>
                      )}
                      {a && (
                        <small>Initiator · {a.origin || "Unclassified"}</small>
                      )}
                      {a?.status === "complete" &&
                        (r.available && (own || a.allowed) ? (
                          <Link
                            href={
                              own
                                ? "/reviews/" + a.id + "?results=1"
                                : "/admin?review=" + a.id + "#inspect-review"
                            }
                          >
                            {own
                              ? "Open digital assessment"
                              : "Open audited assessment"}{" "}
                            →
                          </Link>
                        ) : (
                          <small>
                            Detailed assessment requires current owner
                            permission.
                          </small>
                        ))}
                    </div>
                  );
                })}
              </details>
            );
          })}
        </section>
        <div className="crm-panels">
          <section>
            <h2>Enquiries</h2>
            {!enquiries.length && <p>No recorded enquiries.</p>}
            {enquiries.map((e) => (
              <article
                className="crm-entry"
                key={String(e.id)}
                id={"enquiry-" + e.id}
              >
                <strong>
                  {String(e.service)} · {String(e.status)}
                </strong>
                <small>
                  {crmDate(e.created_at)} {e.converted_at ? " · Converted" : ""}
                </small>
                <p>{String(e.message)}</p>
                {!!e.contact_email && <p>{String(e.contact_email)}</p>}
              </article>
            ))}
          </section>
          <section>
            <h2>Payments</h2>
            {!payments.length && <p>No recorded payments.</p>}
            {payments.map((c) => (
              <article
                className="crm-entry"
                key={String(c.id)}
                id={"payment-" + c.id}
              >
                <strong>
                  {String(c.source)} · {crmMoney(c.amount_pence)} ·{" "}
                  {String(c.status)}
                </strong>
                <small>
                  {c.livemode ? "Live" : "Test"} ·{" "}
                  {crmDate(c.paid_at || c.created_at)} ·{" "}
                  {crmMoney(c.refunded_pence)} refunded
                </small>
              </article>
            ))}
          </section>
        </div>
        <section>
          <h2>Relationship history</h2>
          <ol className="crm-history">
            {history.map((e, i) => (
              <li key={i}>
                <time>{engagementTime(e.created_at)}</time>
                <span>
                  {String(e.label)} {e.detail ? " · " + e.detail : ""}{" "}
                  {e.feedback ? (
                    <Link
                      href={
                        "/admin?feedback=" + e.feedback + "#feedback-learning"
                      }
                    >
                      Open feedback →
                    </Link>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {followup && <FollowupDraft record={followup} />}
        <section>
          <h2>Founder notes</h2>
          <FounderNote id={id} />
          {notes.map((n) => (
            <article className="crm-entry" key={String(n.id)}>
              <small>
                {crmDate(n.created_at)} · {String(n.name || n.email)}
              </small>
              <p>{String(n.reason)}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
