import Link from "next/link";
import { requireFounderPage } from "@/lib/founder-page";
import {
  engagementList,
  engagementFilters,
  type EngagementParams,
} from "@/lib/founder-engagement";
import {
  sourceLabels,
  relationshipStatuses,
  opportunityLabels,
  engagementTime,
} from "@/lib/engagement-options";
import { frameworkNames, type Framework } from "@/lib/rubric";
import { EngagementFeed, engagementHref } from "@/components/engagement-feed";
import { EngagementRefresh } from "@/components/engagement-refresh";
export const metadata = { title: "Customer engagement · Founder Dashboard" };
export default async function Engagement({
  searchParams,
}: {
  searchParams: Promise<EngagementParams>;
}) {
  const raw = await searchParams,
    filters = engagementFilters(raw);
  const path = (page: number) =>
    "/founder/engagement?" +
    new URLSearchParams({ ...filters, page: String(page) });
  await requireFounderPage(path(filters.page));
  const rows = await engagementList(raw);
  return (
    <div className="crm">
      <header className="crm-head">
        <Link href="/founder">← Founder dashboard</Link>
        <h1>Customer engagement</h1>
        <p>
          Find the people behind a review and decide who to follow up with next.
        </p>
      </header>
      <nav className="eng-shortcuts" aria-label="Follow-up priorities">
        {[
          ["Needs attention", "attention"],
          ["Due for follow-up", "due"],
          ["Incomplete checkouts", "checkout"],
          ["Paid reviews", "paid"],
          ["Customer feedback", "feedback"],
        ].map(([label, key]) => (
          <Link key={key} href={"?filter=" + key}>
            {label}
          </Link>
        ))}
        <Link href="?source=organic&filter=new">New organic customers</Link>
      </nav>
      <form className="crm-filters">
        <label>
          Find a customer or report
          <input
            name="q"
            defaultValue={filters.q}
            maxLength={150}
            placeholder="Name, email, organisation or report"
          />
        </label>
        <label>
          Source
          <select name="source" defaultValue={filters.source}>
            {Object.entries(sourceLabels).map(([v, k]) => (
              <option value={v} key={v}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <label>
          Opportunity
          <select name="filter" defaultValue={filters.filter}>
            {Object.entries(opportunityLabels).map(([v, k]) => (
              <option value={v} key={v}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={filters.status}>
            <option value="">Every status</option>
            {relationshipStatuses.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={filters.sort}>
            <option value="recent">Recent activity</option>
            <option value="due">Next follow-up</option>
          </select>
        </label>
        <button className="button primary">Apply filters</button>
      </form>
      <main className="crm-content">
        <section>
          <h2>{opportunityLabels[filters.filter]}</h2>
          <p>
            {rows.length
              ? String(rows[0].total) + " matching records"
              : "No matching records"}{" "}
            · Times in Kampala
          </p>
          {rows.map((r) => (
            <article
              className="crm-entry eng-record"
              key={String(r.review || r.report || r.person)}
            >
              <div>
                <Link href={engagementHref(r)}>
                  <strong>
                    {String(
                      r.org || r.name || r.email || "Unidentified organisation",
                    )}
                  </strong>{" "}
                  · {String(r.title || "Customer profile")} →
                </Link>
                <small>
                  {[
                    r.name,
                    r.email,
                    r.framework
                      ? frameworkNames[r.framework as Framework]
                      : null,
                    r.processing,
                    r.tier ? String(r.tier) + " intelligence" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                <span>
                  {sourceLabels[r.source as keyof typeof sourceLabels]} ·{" "}
                  {String(r.status)}
                </span>
              </div>
              <div>
                <time>{engagementTime(r.recent)}</time>
                <small>
                  {[
                    r.next_followup ? "Follow up " + r.next_followup : "",
                    r.human ? "Specialist enquiry" : "",
                    r.checkout && !r.tier ? "Checkout started" : "",
                    r.paid ? "Paid review" : "",
                    r.feedback ? "Feedback received" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </div>
            </article>
          ))}
          <nav className="crm-pagination">
            {filters.page > 1 && (
              <Link href={path(filters.page - 1)}>← Previous</Link>
            )}
            {Number(rows[0]?.total) > filters.page * 30 && (
              <Link href={path(filters.page + 1)}>Next →</Link>
            )}
          </nav>
        </section>
        <EngagementFeed />
        <EngagementRefresh />
      </main>
    </div>
  );
}
