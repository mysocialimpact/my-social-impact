import { FounderFunders } from "@/components/founder-funders";
import { funderDirectoryUrl } from "@/lib/founder-outreach";
import { OnboardingTests } from "@/components/onboarding-tests";
import { query } from "@/lib/db";
import Link from "next/link";
import { founderAccounts } from "@/lib/founder-data";
import { requireFounderPage } from "@/lib/founder-page";
import { scopeLabels, readScope } from "@/lib/founder-filters";
import { crmDate, reviewPlanLabel } from "@/lib/founder-format";
export const metadata = { title: "People & Clients · Founder Dashboard" };
export default async function People({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const p = await searchParams;
  if (p.segment === "funders") return <FounderFunders filters={p} />;
  const actor = await requireFounderPage("/founder/people");
  const scope = readScope(p.scope || null),
    q = String(p.q || "")
      .trim()
      .slice(0, 150),
    page = Math.min(1000000, Math.max(1, Math.floor(Number(p.page) || 1))),
    sort = p.sort || "active",
    filter = p.filter || "";
  const [rows, tests] = await Promise.all([
    founderAccounts(q, page, scope, filter, sort),
    query<{ id: string }>(
      "SELECT resource_id AS id FROM director.audit WHERE actor_id=$1 AND action='onboarding-test-created' ORDER BY id DESC LIMIT 5",
      [actor.id],
    ),
  ]);
  const pageUrl = (n: number) =>
    "?" + new URLSearchParams({ scope, q, sort, filter, page: String(n) });
  return (
    <div className="crm">
      <header className="crm-head">
        <Link href="/founder">← Founder Dashboard</Link>
        <h1>
          People &amp; <em>Clients.</em>
        </h1>
        <Link href={funderDirectoryUrl}>
          Funders &amp; investors prospect list →
        </Link>
      </header>
      <OnboardingTests recent={tests.map((test) => test.id)} />
      <form className="crm-filters">
        <label>
          Search people and reports
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={150}
            placeholder="Name, email, organisation or report title"
          />
        </label>
        <label>
          Accounts
          <select name="scope" defaultValue={scope}>
            {Object.entries(scopeLabels).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Activity
          <select name="filter" defaultValue={filter}>
            {[
              ["", "Any activity"],
              ["free", "Free review only"],
              ["upgraded", "Paid report upgrade"],
              ["reports", "Uploaded a report"],
              ["assessments", "Completed an assessment"],
              ["enquiries", "Made an enquiry"],
              ["paid", "Has paid"],
              ["recent", "Active in 30 days"],
            ].map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={sort}>
            {[
              ["active", "Last activity"],
              ["registered", "Registration date"],
              ["reports", "Number of reports"],
            ].map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button className="button primary">Search</button>
      </form>
      <section className="crm-content">
        <h2>{scopeLabels[scope]}</h2>
        {rows.length > 0 ? (
          <>
            <p>
              {String(rows[0].total)} matching accounts · Page {page}
            </p>
            <div
              className="founder-table crm-directory"
              role="region"
              aria-label="People and clients"
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    {[
                      "Person",
                      "Organisation",
                      "Registered",
                      "Last active",
                      "Uploads",
                      "Completed",
                      "Enquiries",
                      "Live payments",
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={String(r.id)}>
                      <td>
                        <Link
                          href={
                            "/founder/people/" +
                            encodeURIComponent(String(r.id))
                          }
                        >
                          {String(r.name || r.email || "Unnamed account")} →
                        </Link>
                        <small>{String(r.email || "Email unavailable")}</small>
                        <small>{String(r.account_class)}</small>
                        <strong>{reviewPlanLabel(r.review_plan)}</strong>
                      </td>
                      <td data-label="Organisation">
                        {String(r.organisation || "Not supplied")}
                      </td>
                      <td data-label="Registered">{crmDate(r.created_at)}</td>
                      <td data-label="Last active">{crmDate(r.last_seen)}</td>
                      {["reports", "assessments", "enquiries", "payments"].map(
                        (k) => (
                          <td
                            key={k}
                            data-label={k === "assessments" ? "Completed" : k}
                          >
                            {String(r[k])}
                            {k === "enquiries" && !!r.enquiry_status && (
                              <small>{String(r.enquiry_status)}</small>
                            )}
                            {k === "payments" && !!r.payment_status && (
                              <small>
                                {String(r.payment_status).replaceAll("_", " ")}
                              </small>
                            )}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p>No matching accounts on this page.</p>
        )}
        <nav className="crm-pagination">
          {page > 1 && <Link href={pageUrl(page - 1)}>← Previous</Link>}
          {Number(rows[0]?.total) > page * 30 && (
            <Link href={pageUrl(page + 1)}>Next →</Link>
          )}
        </nav>
      </section>
    </div>
  );
}
