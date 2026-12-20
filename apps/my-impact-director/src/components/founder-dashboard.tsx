"use client";
import Image from "next/image";
import { campaignName, challengePath } from "@/lib/challenge";
import { LiteOperations } from "./lite-operations";
import "./lite-operations.css";
import { CommercialIntelligence } from "./commercial-intelligence";
import { outreachStatuses, funderDirectoryUrl } from "@/lib/founder-outreach";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession, api } from "./session";
import { AdminContributions } from "./admin-contributions";
import type { upgradeAnalytics } from "@/lib/upgrade-analytics";
import { reviewPlanLabel } from "@/lib/founder-format";
import { frameworkNames } from "@/lib/rubric";
import {
  costScopeLabels,
  readCostScope,
  scopeLabels,
  type CostScope,
  type Scope,
} from "@/lib/founder-filters";
import type { AssessmentCost } from "@/lib/founder-report-costs";
import {
  assessmentTierNames,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
type Row = Record<string, string | number | boolean | null>;
type Overview = {
  metrics: Row;
  upgrades: Awaited<ReturnType<typeof upgradeAnalytics>>;
  feedback: Row[];
  attention: Row[];
  frameworks: Row[];
  funnel: { count: number; rate: number | null; dropoff: number | null }[];
};
type Costs = {
  summary: Row[];
  attribution: Row[];
  daily: Row[];
  frameworks: Row[];
  documents: Row;
  reports: AssessmentCost[];
  performance?: Row[];
  hasMore: boolean;
  matched: number;
  matchedCost: string | null;
  incomplete: boolean;
  feedback: Row[];
};
const tabs = [
  ["overview", "Overview"],
  ["lite", "Diagnostic Lite"],
  ["commercial", "Commercial Sustainability"],
  ["accounts", "Accounts"],
  ["activity", "Activity"],
  ["reviews", "Reviews"],
  ["enquiries", "Enquiries"],
  ["payments", "Payments"],
  ["costs", "AI Costs"],
] as const;
type Section = (typeof tabs)[number][0];
const count = (v: unknown) => Number(v || 0).toLocaleString("en-GB"),
  usd = (v: unknown) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(Number(v || 0)),
  gbp = (v: unknown) =>
    new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    }).format(Number(v || 0) / 100);
const date = (v: unknown) =>
  v
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Kampala",
      }).format(new Date(String(v)))
    : "—";
const framework = (v: unknown) =>
  frameworkNames[String(v) as keyof typeof frameworkNames] ||
  (v === "document"
    ? "Shared document preparation"
    : String(v || "Legacy assessment"));
export function FounderDashboard({
  notifications,
  festive,
}: {
  notifications?: React.ReactNode;
  festive: boolean;
}) {
  const { user, loading, error: sessionError } = useSession(),
    [scope, setScope] = useState<Scope>("customer"),
    [section, setSection] = useState<Section>("overview"),
    [data, setData] = useState<Overview | Costs | Row[] | null>(null),
    [q, setQ] = useState(""),
    [search, setSearch] = useState(""),
    [work, setWork] = useState<CostScope>("all"),
    [kind, setKind] = useState("assessments"),
    [days, setDays] = useState(30),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [owner, setOwner] = useState(""),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (
      !user?.founder ||
      section === "lite" ||
      section === "payments" ||
      section === "commercial"
    )
      return;
    let active = true;
    setData(null);
    setError("");
    const params = new URLSearchParams({
      section,
      work,
      kind,
      scope: section === "overview" ? scope : "all",
      q: search,
      days: String(days),
      status,
      page: String(page),
      owner,
    });
    api("/api/founder?" + params)
      .then((d) => {
        if (active) setData(d.data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [
    user?.founder,
    work,
    kind,
    section,
    search,
    days,
    status,
    page,
    owner,
    refresh,
    scope,
  ]);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("section") === "commercial")
      setSection("commercial");
  }, []);
  function chooseSection(key: Section) {
    if (key === section) return;
    if (section === "costs" || key === "costs") {
      setQ("");
      setSearch("");
    }
    setSection(key);
    const url = new URL(location.href);
    if (key === "commercial") url.searchParams.set("section", key);
    else url.searchParams.delete("section");
    history.replaceState(null, "", url);
    setOwner("");
    setStatus("");
    setPage(1);
    setData(null);
  }
  if (loading)
    return (
      <section className="section">
        <p role="status">Opening your Founder Dashboard…</p>
      </section>
    );
  if (!user || user.anonymous)
    return (
      <section className="founder-entry section">
        <p className="eyebrow">Founder access</p>
        <h1>
          Your view of
          <br />
          <em>the whole picture.</em>
        </h1>
        <p>Sign in with your verified Founder account to continue.</p>
        <Link className="button primary" href="/login?next=/founder">
          Sign in →
        </Link>
        {sessionError && <p role="alert">{sessionError}</p>}
      </section>
    );
  if (!user.founder)
    return (
      <section className="section">
        <h1>Your reports are ready for you.</h1>
        <p>This dashboard is restricted to the Founder account.</p>
        <Link href="/reviews">Go to My Progress →</Link>
      </section>
    );
  const rows = Array.isArray(data) ? data : [];
  return (
    <div className="founder-dashboard">
      <header className="founder-hero featured-campaign">
        <div>
          <p className="eyebrow">Founder Dashboard · My Impact Director</p>
          <h1>
            The whole <em>picture.</em>
          </h1>
        </div>
        <Link href="/founder/challenge" className="campaign-feature">
          <Image
            src={challengePath + (festive ? "-christmas.jpg" : ".jpg")}
            width={1200}
            height={630}
            alt=""
            unoptimized
          />
          <span>
            <strong>
              {festive ? "The Great British Christmas Challenge" : campaignName}
            </strong>
            View campaign performance →
          </span>
        </Link>
        <div>
          <Link className="button primary" href="/founder/intelligence">
            Business Intelligence
          </Link>
          <Link className="button primary" href="/founder/engagement">
            Needs attention →
          </Link>{" "}
          <Link className="button primary" href="/founder/pwc-impact-reporting">
            PwC Impact Reporting Scores →
          </Link>{" "}
          <Link className="button" href="/founder/assessments">
            Assessment Library →
          </Link>{" "}
          <Link className="button" href="/founder/assessment-lab">
            Intelligence Experiments →
          </Link>{" "}
          <Link href="/founder/methodologies">Methodology Library →</Link>{" "}
          <Link href="/founder/assessment-lab/design-comparison">
            Design Review comparison →
          </Link>{" "}
          <Link href="/founder/people">People &amp; Clients →</Link>{" "}
          <Link href={funderDirectoryUrl}>Funders &amp; investors →</Link>
          <Link href="/founder/meetings">Meetings &amp; invoices →</Link>
          <Link href="/founder/promo-codes">Consultation promo codes →</Link>
          <Link href="/founder/people#onboarding">Test onboarding →</Link>
        </div>
        <p>
          Private to {user.email} · Dates in Kampala · Financial records in GBP
          · AI estimates in USD ·{" "}
          <Link href="/admin">Feedback inbox &amp; model readiness →</Link>
        </p>
      </header>
      <section
        className="founder-pwc-feature"
        aria-label="PwC Impact Reporting Scores"
      >
        <Image
          src="/brands/pwc.svg"
          width={84}
          height={64}
          alt="PwC"
          unoptimized
        />
        <div>
          <h2>PwC Impact Reporting Scores</h2>
          <p>12 reports · Building Trust Awards 2026 and 2025</p>
        </div>
        <div>
          <Link className="button primary" href="/founder/pwc-impact-reporting">
            Manage scores →
          </Link>
          <Link href="/pwc-impact-reporting">View public page ↗</Link>
        </div>
      </section>
      <nav className="founder-tabs" aria-label="Founder Dashboard sections">
        <label className="founder-section-picker">
          Dashboard section
          <select
            value={section}
            onChange={(event) =>
              event.target.value.startsWith("/")
                ? window.location.assign(event.target.value)
                : chooseSection(event.target.value as Section)
            }
          >
            {tabs.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
            <option value="/founder/challenge">
              {festive ? "Christmas Challenge" : campaignName}
            </option>
            <option value="/founder/pwc-impact-reporting">
              PwC Impact Reporting Scores
            </option>
            <option value="/founder/assessment-lab">Assessment Lab</option>
            <option value="/founder/impact">Impact</option>
            <option value="/founder/roadmap">Roadmap</option>
          </select>
        </label>
        <Link href="/founder/challenge">
          {festive ? "Christmas Challenge" : campaignName}
        </Link>
        <Link href="/founder/pwc-impact-reporting">
          PwC Impact Reporting Scores
        </Link>
        <Link href="/founder/assessment-lab">Assessment Lab</Link>
        <Link href="/founder/impact">Impact</Link>
        <Link href="/founder/roadmap">Roadmap</Link>
        {tabs.map(([key, label]) => (
          <button
            key={key}
            aria-current={section === key ? "page" : undefined}
            onClick={() => chooseSection(key)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div className="founder-body">
        <div className="founder-toolbar">
          <h2>{tabs.find((t) => t[0] === section)?.[1]}</h2>
          <div>
            {![
              "overview",
              "payments",
              "accounts",
              "commercial",
              "lite",
            ].includes(section) && (
              <label>
                Period{" "}
                <select
                  value={days}
                  onChange={(e) => {
                    setDays(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                  <option value={0}>All time</option>
                </select>
              </label>
            )}
            <button
              className="text-link"
              onClick={() => setRefresh((n) => n + 1)}
            >
              Refresh ↻
            </button>
          </div>
        </div>
        {section === "overview" && (
          <div className="crm-scopes" aria-label="Activity scope">
            {Object.entries(scopeLabels).map(([key, label]) => (
              <button
                key={key}
                aria-pressed={scope === key}
                onClick={() => {
                  if (key !== scope) {
                    setData(null);
                    setScope(key as Scope);
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {owner && (
          <p className="alert">
            Showing the selected account’s records.{" "}
            <button className="text-link" onClick={() => setOwner("")}>
              Show all accounts
            </button>
          </p>
        )}
        {["accounts", "activity", "reviews", "enquiries", "costs"].includes(
          section,
        ) && (
          <form
            className="founder-filters"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q);
              setPage(1);
            }}
          >
            <label>
              Search{" "}
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={
                  section === "costs"
                    ? "Client or report title"
                    : "Name, email or report"
                }
                maxLength={150}
              />
            </label>
            {section === "costs" && (
              <>
                <label>
                  Work by
                  <select
                    value={work}
                    onChange={(e) => {
                      setWork(readCostScope(e.target.value));
                      setPage(1);
                    }}
                  >
                    {Object.entries(costScopeLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Show
                  <select
                    value={kind}
                    onChange={(e) => {
                      setKind(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="assessments">Individual assessments</option>
                    <option value="preparation">
                      Shared document preparation
                    </option>
                  </select>
                </label>
              </>
            )}
            {["reviews", "enquiries"].includes(section) && (
              <label>
                Status{" "}
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {(section === "reviews"
                    ? ["queued", "running", "complete", "failed"]
                    : ["new", "contacted", "closed"]
                  ).map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            )}
            <button className="button secondary">Search →</button>
          </form>
        )}
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        {!data &&
          !error &&
          section !== "payments" &&
          section !== "commercial" &&
          section !== "lite" && <p role="status">Loading the live figures…</p>}
        {section === "overview" &&
          data &&
          !Array.isArray(data) &&
          "metrics" in data && (
            <>
              {notifications}
              <OverviewPanel data={data} scope={scope} />
            </>
          )}
        {section === "lite" && <LiteOperations refresh={refresh} />}
        {section === "commercial" && (
          <CommercialIntelligence refresh={refresh} />
        )}
        {section === "accounts" && data && (
          <>
            <p className="fine-print">
              All classifications are included. Open People &amp; Clients to
              filter by account and engagement. An email is shown as verified
              only after ownership is confirmed.
            </p>
            <Table
              columns={[
                "Account",
                "Joined / active",
                "Sign-in",
                "Reports / assessments",
                "Enquiries / payments",
                "Latest activity",
                "Related records",
              ]}
            >
              {rows.map((r) => (
                <tr key={String(r.id)}>
                  <td>
                    <Link
                      href={
                        "/founder/people/" + encodeURIComponent(String(r.id))
                      }
                    >
                      {String(r.name || "Name not supplied")}
                    </Link>
                    <br />
                    {String(r.email)}
                    <br />
                    <small>
                      {r.email_verified_at
                        ? "Verified email"
                        : "Email not verified"}{" "}
                      · {String(r.account_class)}
                      <br />
                      {String(r.organisation || "Organisation not supplied")}
                    </small>
                  </td>
                  <td>
                    {date(r.created_at)}
                    <br />
                    <small>Active {date(r.last_seen)}</small>
                  </td>
                  <td>
                    {String(
                      r.providers || r.last_auth_method || "Legacy / email",
                    )}
                  </td>
                  <td>
                    {count(r.reports)} / {count(r.assessments)}
                    <br />
                    <strong>{reviewPlanLabel(r.review_plan)}</strong>
                  </td>
                  <td>
                    {count(r.enquiries)} / {count(r.payments)}
                  </td>
                  <td>
                    {String(
                      r.latest_activity || "No tracked account event yet",
                    )}
                  </td>
                  <td>
                    <button
                      className="text-link"
                      onClick={() => {
                        setOwner(String(r.id));
                        setSection("reviews");
                        setSearch("");
                        setQ("");
                      }}
                    >
                      Reviews →
                    </button>
                    <br />
                    <button
                      className="text-link"
                      onClick={() => {
                        setOwner(String(r.id));
                        setSection("enquiries");
                        setSearch("");
                        setQ("");
                      }}
                    >
                      Enquiries →
                    </button>
                    <br />
                    <button
                      className="text-link"
                      onClick={() => {
                        setOwner(String(r.id));
                        setSection("payments");
                      }}
                    >
                      Payments →
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
            <div className="founder-pagination">
              <button
                className="text-link"
                disabled={page === 1}
                onClick={() => setPage((n) => n - 1)}
              >
                ← Previous
              </button>
              <span>
                Page {page} · {count(rows[0]?.total)} accounts
              </span>
              <button
                className="text-link"
                disabled={rows.length < 30}
                onClick={() => setPage((n) => n + 1)}
              >
                Next →
              </button>
            </div>
          </>
        )}
        {section === "activity" && data && (
          <>
            <p className="fine-print">
              Latest 100 matching events. No report text, credentials or sign-in
              links are displayed.
            </p>
            <ol className="founder-timeline">
              {rows.map((r, i) => (
                <li key={`${r.resource}-${r.action}-${i}`}>
                  <time>{date(r.created_at)}</time>
                  <div>
                    <strong>{String(r.action).replaceAll("-", " ")}</strong>
                    <p>
                      {String(r.detail)} ·{" "}
                      {String(r.email || "Actor not established")}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {!rows.length && <Empty />}
          </>
        )}
        {section === "reviews" && data && (
          <>
            <p className="fine-print">
              <Link href="/review">Prepare a published report review →</Link>
              <br />
              Latest 100 matching assessments. Detailed report contents require
              the owner’s sharing permission and an audited inspection reason.
            </p>
            <Table
              columns={[
                "Report / account",
                "Review",
                "Progress",
                "AI cost",
                "Updated",
                "Inspection",
              ]}
            >
              {rows.map((r) => (
                <tr key={String(r.id)}>
                  <td>
                    <strong>{String(r.title)}</strong>
                    <br />
                    {String(r.email)}
                  </td>
                  <td>{framework(r.framework)}</td>
                  <td>
                    <span className={`founder-status ${r.status}`}>
                      {String(r.status)}
                    </span>
                    <br />
                    <small>
                      {r.error_code ? String(r.error_code) : `Stage ${r.stage}`}
                    </small>
                  </td>
                  <td>{usd(r.cost_usd)}</td>
                  <td>{date(r.updated_at)}</td>
                  <td>
                    {Boolean(r.available) && (
                      <p>
                        <Link href={"/founder/engagement/" + r.id}>
                          Assessment and follow-up →
                        </Link>
                      </p>
                    )}
                    {Boolean(r.outreach_available) && (
                      <p>
                        <Link
                          href={`/reviews/${r.id}?results=1#founder-outreach`}
                        >
                          Preview and invite the organisation →
                        </Link>
                      </p>
                    )}
                    {r.inspection_allowed ? (
                      <Link href={`/admin?review=${r.id}`}>
                        Open consented inspection →
                      </Link>
                    ) : (
                      "Owner permission required"
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          </>
        )}
        {section === "enquiries" && data && (
          <Table
            columns={["Contact", "Enquiry", "Received", "Status", "Conversion"]}
          >
            {rows.map((r) => (
              <tr key={String(r.id)}>
                <td>
                  <strong>{String(r.name || "Name not supplied")}</strong>
                  <br />
                  {String(r.email)}
                </td>
                <td>
                  <strong>{String(r.service)}</strong>
                  <p className="founder-message">{String(r.message)}</p>
                </td>
                <td>{date(r.created_at)}</td>
                <td>
                  <select
                    aria-label={`Status for enquiry from ${r.email}`}
                    value={String(r.status)}
                    onChange={async (e) => {
                      try {
                        await api("/api/founder", {
                          method: "POST",
                          headers: { "content-type": "application/json" },
                          body: JSON.stringify({
                            id: r.id,
                            status: e.target.value,
                            converted: !!r.converted_at,
                          }),
                        });
                        setRefresh((n) => n + 1);
                      } catch (e) {
                        setError(
                          e instanceof Error ? e.message : "Please try again.",
                        );
                      }
                    }}
                  >
                    {outreachStatuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <button
                    className="text-link"
                    onClick={async () => {
                      try {
                        await api("/api/founder", {
                          method: "POST",
                          headers: { "content-type": "application/json" },
                          body: JSON.stringify({
                            id: r.id,
                            status: r.status,
                            converted: !r.converted_at,
                          }),
                        });
                        setRefresh((n) => n + 1);
                      } catch (e) {
                        setError(
                          e instanceof Error ? e.message : "Please try again.",
                        );
                      }
                    }}
                  >
                    {r.converted_at ? "Converted · undo" : "Mark converted"}
                  </button>
                  <small>{r.converted_at && date(r.converted_at)}</small>
                </td>
              </tr>
            ))}
          </Table>
        )}
        {section === "payments" && (
          <AdminContributions key={refresh} owner={owner} />
        )}
        {section === "costs" &&
          data &&
          !Array.isArray(data) &&
          "summary" in data && (
            <CostsPanel
              data={data}
              page={page}
              onPage={setPage}
              showOverview={work === "all" && !search && kind === "assessments"}
              preparation={kind === "preparation"}
            />
          )}
      </div>
    </div>
  );
}
function Table({
  columns,
  children,
}: {
  columns: string[];
  children: React.ReactNode;
}) {
  return (
    <div
      className="founder-table"
      tabIndex={0}
      role="region"
      aria-label={columns.join(", ")}
    >
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {Array.isArray(children) && !children.length && <Empty />}
    </div>
  );
}
function Empty() {
  return (
    <p className="founder-empty">
      Nothing here yet. New activity will appear as people use My Impact
      Director.
    </p>
  );
}
function UpgradeAnalyticsPanel({ data }: { data: Overview["upgrades"] }) {
  const [fx, setFx] = useState("0.80");
  const rate = Number(fx);
  const validRate = Number.isFinite(rate) && rate > 0;
  const { stages, weeks } = data;
  const counts = [stages.seen, stages.quoted, stages.opened, stages.paid];
  return (
    <section className="founder-panel">
      <h3>From offer to paid AI review</h3>
      <p>
        Each account counts once per step. A journey follows the same review
        from its visible offer to a requested price, an opened Stripe form and a
        confirmed payment. A price request counts when the server returns a
        quote. Percentages use the preceding step.
      </p>
      <div className="founder-funnel">
        {["Saw offer", "Requested price", "Opened checkout", "Paid"].map(
          (label, index) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{count(counts[index])}</strong>
              {index > 0 && (
                <small>
                  {counts[index - 1]
                    ? `${Math.round((1000 * counts[index]) / counts[index - 1]) / 10}% progressed`
                    : "No preceding accounts"}
                </small>
              )}
            </div>
          ),
        )}
      </div>
      <p className="fine-print">
        Offer tracking begins with this release. Earlier impressions are
        unavailable. A later refund affects receipts and current access. The
        original payment still counts here.
      </p>
      <h3>First free review · 30-day economics</h3>
      <p>
        Each week groups report owners by their first completed free report. The
        purchase window is the following 30 days. Free AI costs include document
        preparation and earlier attempts for those accounts. Paid AI costs
        follow their Advanced and Ultimate orders. Net receipts deduct recorded
        refunds, disputed amounts and Stripe fees.
      </p>
      {weeks.length ? (
        <>
          <label>
            Planning exchange rate · GBP per US dollar{" "}
            <input
              type="number"
              min="0.0001"
              step="any"
              value={fx}
              onChange={(event) => setFx(event.target.value)}
            />
          </label>
          <p className="fine-print">
            The starting rate of £0.80 per US dollar is an editable assumption.
            Contribution covers AI and Stripe costs before overheads. A 20%
            scenario uses the observed net receipts and paid AI cost per buyer
            at the same tier mix.
          </p>
          <Table
            columns={[
              "Week starting",
              "Upgraded in 30 days",
              "Paid orders",
              "Net receipts",
              "Free / paid AI",
              "Contribution",
              "At 20% conversion",
            ]}
          >
            {weeks.map((w) => {
              const net = (w.receipts_pence - w.fees_pence) / 100;
              const contribution = net - (w.free_usd + w.paid_usd) * rate;
              const scenario = w.buyers
                ? ((net - w.paid_usd * rate) / w.buyers) * w.people * 0.2 -
                  w.free_usd * rate
                : null;
              return (
                <tr key={w.week}>
                  <td>
                    {w.week}
                    <br />
                    <small>
                      {w.mature === w.people
                        ? "30-day window complete"
                        : `${w.mature} of ${w.people} windows complete`}
                    </small>
                  </td>
                  <td>
                    {w.buyers} / {w.people} ·{" "}
                    {Math.round((1000 * w.buyers) / w.people) / 10}%
                  </td>
                  <td>
                    {w.advanced} Advanced · {w.ultimate} Ultimate
                  </td>
                  <td>
                    {w.fees_missing ? (
                      <>
                        {gbp(w.receipts_pence)} after refunds and holds
                        <br />
                        <small>Stripe fees incomplete</small>
                      </>
                    ) : (
                      gbp(w.receipts_pence - w.fees_pence)
                    )}
                  </td>
                  <td>
                    {usd(w.free_usd)} / {usd(w.paid_usd)}
                  </td>
                  <td>
                    {w.incomplete
                      ? "Incomplete cost or fee data"
                      : validRate
                        ? gbp(contribution * 100)
                        : "Enter an exchange rate"}
                  </td>
                  <td>
                    {w.incomplete || !validRate || scenario === null
                      ? "Insufficient data"
                      : gbp(scenario * 100)}
                  </td>
                </tr>
              );
            })}
          </Table>
        </>
      ) : (
        <p>No completed free reviews in this account group yet.</p>
      )}
    </section>
  );
}
function OverviewPanel({ data, scope }: { data: Overview; scope: Scope }) {
  const m = data.metrics;
  const drill = (metric: string, framework = "") =>
    "/founder/engagement/records?" +
    new URLSearchParams({ scope, metric, framework });
  const reviewed = Number(m.review_customers);
  const upgraded = Number(m.upgraded_customers);
  const feedbackTask = data.feedback.find(
    (r) =>
      scope === "all" ||
      r.class === scope ||
      (scope === "uncertain" &&
        ["unclassified", "test"].includes(String(r.class))),
  );
  return (
    <>
      <p className="crm-context">
        {scopeLabels[scope]} · All time unless labelled
      </p>
      <section
        className="founder-panel"
        aria-labelledby="review-conversion-title"
      >
        <h3 id="review-conversion-title">Free-to-paid report conversion</h3>
        <p>
          {reviewed > 0 ? (
            <>
              <strong>
                {((100 * upgraded) / reviewed).toLocaleString("en-GB", {
                  maximumFractionDigits: 1,
                })}
                %
              </strong>{" "}
              · {count(upgraded)} of {count(reviewed)} review accounts have a
              paid upgrade.
            </>
          ) : (
            "No accounts with a completed free review in this group yet."
          )}
        </p>
        <p>
          <Link href={`/founder/people?scope=${scope}&filter=free`}>
            Free only ({count(reviewed - upgraded)}) →
          </Link>
          {" · "}
          <Link href={`/founder/people?scope=${scope}&filter=upgraded`}>
            Paid upgrade ({count(upgraded)}) →
          </Link>
        </p>
        <p className="fine-print">
          All time. Each registered account counts once when it owns a completed
          free report or buys a follow-up on one. Paid upgrades include live AI
          assessments and qualifying Human Intelligence bookings. Refunds and
          disputes can remove an upgrade. Voluntary support is tracked
          separately.
        </p>
      </section>
      <UpgradeAnalyticsPanel data={data.upgrades} />
      <div className="founder-metrics">
        {[
          [
            scope === "customer"
              ? "External customer accounts"
              : "Registered accounts",
            m.accounts,
            "accounts",
          ],
          ["New today", m.today, "today"],
          ["New this week", m.week, "week"],
          ["Active in 30 days", m.active, "active"],
          ["Reports uploaded", m.uploads, "uploads"],
          ["Assessments complete", m.completed, "completed"],
          ["Service enquiries", m.enquiries, "enquiries"],
          ["Paying accounts", m.paying_people, "paying"],
          [
            "MSI receipts after refunds",
            gbp(Number(m.gross_pence) - Number(m.refunded_pence)),
            "receipts",
          ],
          ["Feedback needing attention", m.feedback_count, "feedback"],
        ].map(([label, value, metric]) => (
          <div key={String(label)}>
            <Link href={drill(String(metric))}>{String(label)}</Link>
            <strong>
              {label === "MSI receipts after refunds"
                ? String(value)
                : count(value)}
            </strong>
          </div>
        ))}
      </div>
      <div className="founder-financials">
        <div>
          <span>Live support received</span>
          <strong>{gbp(m.gross_pence)}</strong>
        </div>
        <div>
          <span>Refunds</span>
          <strong>{gbp(m.refunded_pence)}</strong>
        </div>
        <div>
          <span>After refunds, before Stripe fees</span>
          <strong>
            {gbp(Number(m.gross_pence) - Number(m.refunded_pence))}
          </strong>
        </div>
        <div>
          <span>AI cost estimate · all activity</span>
          <strong>{usd(m.ai_cost_usd)}</strong>
        </div>
      </div>
      <p className="fine-print">
        Linked sign-ins count once. Report and assessment totals follow their
        recorded initiator. Historical uploads without actor evidence appear
        under Tests &amp; Unclassified. Active covers the last 30 days. Payment
        figures cover confirmed MSI report sales and voluntary support for The
        Ideas Shed Limited, with refunds deducted before fees.
      </p>
      <div className="crm-panels">
        <section className="founder-panel">
          <h3>Feedback needing attention</h3>
          <p>{count(m.inbox_count)} outstanding across all activity</p>
          {data.feedback.map((r) => (
            <Link
              className="crm-task"
              key={String(r.id)}
              href={"/admin?feedback=" + r.id + "#feedback-learning"}
            >
              <strong>
                {String(r.rating ? r.rating + " / 5" : "Feedback")} ·{" "}
                {String(r.page)}
              </strong>
              <span>
                {String(r.comment || r.theme || "Rating only").slice(0, 150)}
              </span>
              <small>
                {[
                  r.class,
                  r.priority,
                  r.framework,
                  r.reply_consent ? "Personal reply requested" : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                →
              </small>
            </Link>
          ))}
          <Link href="/admin#feedback-learning">
            Open full feedback inbox →
          </Link>
        </section>
        <section className="founder-panel">
          <h3>What needs your attention?</h3>
          <p>Last 30 days · {scopeLabels[scope]}</p>
          {feedbackTask && (
            <Link
              className="crm-task"
              href={"/admin?feedback=" + feedbackTask.id + "#feedback-learning"}
            >
              Review outstanding feedback →
            </Link>
          )}
          {data.attention.map((r, i) => (
            <Link
              className="crm-task"
              key={i}
              href={
                "/founder/people/" +
                encodeURIComponent(String(r.person)) +
                "#" +
                r.anchor
              }
            >
              <strong>{String(r.label)} →</strong>
              <small>{date(r.created_at)}</small>
            </Link>
          ))}
          {!data.attention.length && !feedbackTask && (
            <p>No recent follow-up items in this scope.</p>
          )}
        </section>
      </div>
      <section className="founder-panel">
        <p className="eyebrow">The journey</p>
        <h3>From first visit to next step.</h3>
        <p>
          <strong>{count(m.visitor_sessions)}</strong> recorded browser sessions
          across all activity. Sessions are not unique people and include
          historic test visits.
        </p>
        <div className="founder-funnel">
          {data.funnel.map((r, i) => (
            <div key={i}>
              <span>
                {
                  [
                    "Registered",
                    "Uploaded",
                    "Completed review",
                    "Service enquiry",
                    "Paying contributor",
                  ][i]
                }
              </span>
              <strong>{count(r.count)}</strong>
              <div
                className="funnel-bar"
                style={{
                  width: `${Math.max(2, (r.count / Math.max(1, data.funnel[0].count)) * 100)}%`,
                }}
              />
              {i > 0 && (
                <small>
                  {r.rate === null
                    ? "No previous-stage accounts"
                    : `${r.rate}% progressed · ${r.dropoff} have not progressed`}
                </small>
              )}
            </div>
          ))}
        </div>
        <p className="fine-print">
          This is a sequential registered-account cohort: each stage must occur
          after the previous stage. Payments cover MSI report sales and
          voluntary support. Visitor sessions are shown separately because they
          cannot reliably be matched to unique people.
        </p>
      </section>
      <section className="founder-panel">
        <h3>Assessment activity</h3>
        <p>
          <Link href={drill("started")}>{count(m.started)} started</Link> ·{" "}
          <Link href={drill("failed")}>{count(m.failed)} failed</Link> ·{" "}
          <Link href={drill("conversions")}>
            {count(m.conversions)} enquiries marked converted
          </Link>{" "}
          ·{" "}
          <Link href={drill("month")}>
            {count(m.month)} accounts registered this month
          </Link>
        </p>
        <Table columns={["Assessment", "Completed", "Preparing", "Failed"]}>
          {data.frameworks.map((r) => (
            <tr key={String(r.framework)}>
              <td>{framework(r.framework)}</td>
              <td>
                <Link href={drill("completed", String(r.framework))}>
                  {count(r.completed)}
                </Link>
              </td>
              <td>
                <Link href={drill("preparing", String(r.framework))}>
                  {count(r.preparing)}
                </Link>
              </td>
              <td>
                <Link href={drill("failed", String(r.framework))}>
                  {count(r.failed)}
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      </section>
    </>
  );
}
function ReportCosts({ job }: { job: AssessmentCost }) {
  const [fx, setFx] = useState("");
  const exchange = Number(fx);
  const price = (job.packagePrice ?? 0) / 100;
  const margin =
    job.packageAiUsd != null && price > 0 && exchange > 0
      ? price - job.packageAiUsd * exchange
      : null;
  const models = [
    ...new Set(job.calls.map((call) => call.model || "Model not recorded")),
  ];
  if (job.model && !models.includes(job.model)) models.push(job.model);
  return (
    <details className="founder-cost-report">
      <summary>
        <span className="cost-date">{date(job.at)}</span>
        <span>
          <strong>{job.client || "Client not recorded"}</strong>
          <small>{job.title}</small>
        </span>
        <span>
          {framework(job.framework)}
          {job.tier && (
            <small>{assessmentTierNames[job.tier as AssessmentTier]}</small>
          )}
        </span>
        <span>
          {models.length
            ? models.map((model) => (
                <span className="report-cost-model" key={model}>
                  {model}
                </span>
              ))
            : "Model not recorded"}
        </span>
        <span className="cost-amount">
          <strong>{job.cost === null ? "Not recorded" : usd(job.cost)}</strong>
          {job.partial && <small>Partial estimate</small>}
        </span>
      </summary>
      <div className="founder-cost-job">
        <p>
          {job.status} · {job.version} · {costScopeLabels[job.work]}
          {job.owner_fallback && " (by report owner; initiator unrecorded)"}
        </p>
        <p>
          {job.reportId && <>Report {job.reportId} · </>}
          {job.pages != null && <>{job.pages} pages · </>}
          {job.elapsedSeconds != null && <>{job.elapsedSeconds}s elapsed · </>}
          {job.calls.length} recorded attempts
        </p>
        {job.packagePrice != null && (
          <details>
            <summary>Package price and AI-only margin estimate</summary>
            <p>
              Listed price £{price.toFixed(2)} · Estimated package AI cost{" "}
              {job.packageAiUsd == null
                ? "incomplete or unavailable"
                : usd(job.packageAiUsd)}
            </p>
            {job.packageAiUsd != null && (
              <label>
                Planning GBP per USD{" "}
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={fx}
                  onChange={(event) => setFx(event.target.value)}
                />
              </label>
            )}
            {margin !== null && (
              <p>
                Estimated contribution after AI £{margin.toFixed(2)} (
                {((100 * margin) / price).toFixed(1)}%). Excludes delivery
                labour, taxes, payment fees and overhead.
              </p>
            )}
          </details>
        )}
        {job.calls.length ? (
          <Table
            columns={[
              "Recorded at",
              "Model used",
              "Stage / attempt",
              "Status",
              "Tokens in / out / cached",
              "Queue / preparation / processing",
              "Estimated USD",
            ]}
          >
            {job.calls.map((call) => (
              <tr key={call.id}>
                <td>{date(call.at)}</td>
                <td>
                  {call.model || "Model not recorded"}
                  {call.reasoning ? ` · ${call.reasoning}` : ""}
                </td>
                <td>
                  {call.stage ?? "—"} / {call.attempt}
                </td>
                <td>{call.status}</td>
                <td>
                  {call.input ?? "—"} / {call.output ?? "—"} /{" "}
                  {call.cached ?? "—"}
                </td>
                <td>
                  {[call.queueMs, call.preparationMs, call.durationMs]
                    .map((ms) =>
                      ms == null ? "—" : `${(ms / 1000).toFixed(1)}s`,
                    )
                    .join(" / ")}
                </td>
                <td>{call.cost === null ? "Not recorded" : usd(call.cost)}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <p>No itemised calls recorded.</p>
        )}
      </div>
    </details>
  );
}
function CostsPanel({
  showOverview,
  preparation,
  data,
  page,
  onPage,
}: {
  showOverview: boolean;
  preparation: boolean;
  data: Costs;
  page: number;
  onPage: (value: number) => void;
}) {
  return (
    <>
      <section aria-labelledby="report-cost-heading">
        <h3 id="report-cost-heading">
          {preparation ? "Shared preparation costs" : "Cost per assessment"}
        </h3>
        <p>
          {data.matched} {preparation ? "preparation jobs" : "assessments"} ·{" "}
          {data.matchedCost === null ? (
            "No cost recorded"
          ) : (
            <>
              <strong>{usd(data.matchedCost)}</strong>{" "}
              {data.incomplete ? "partially recorded" : "estimated"} USD
            </>
          )}
        </p>
        <div className="founder-cost-head" aria-hidden="true">
          <span>Date · Kampala</span>
          <span>Client / report</span>
          <span>Assessment</span>
          <span>Model used</span>
          <span>Estimated cost</span>
        </div>
        {data.reports.map((job) => (
          <ReportCosts key={job.id} job={job} />
        ))}
        {!data.reports.length && <p>No runs match these filters.</p>}
        {(page > 1 || data.hasMore) && (
          <nav className="founder-pages" aria-label="Report cost pages">
            <button disabled={page === 1} onClick={() => onPage(page - 1)}>
              Previous
            </button>{" "}
            Page {page}{" "}
            <button disabled={!data.hasMore} onClick={() => onPage(page + 1)}>
              Next
            </button>
          </nav>
        )}
        <p className="fine-print">
          Newest first. Select a row for recorded calls and retries. Costs use
          full precision before rounding to cents. Older runs without a recorded
          initiator use the known report owner where available.
        </p>
      </section>
      {showOverview && (
        <>
          <h3>Paid assessment performance</h3>
          <p className="fine-print">
            Elapsed time includes queueing and retries. Cost is estimated from
            recorded token usage and provider rates. Historical failures without
            a recorded error code are excluded from the call-error count.
          </p>
          <Table
            columns={[
              "Intelligence / perspective",
              "Origin / length",
              "Completed / started",
              "Interrupted",
              "Median / p90",
              "Calls / recorded errors",
              "AI cost",
            ]}
          >
            {data.performance?.map((row) => (
              <tr
                key={[row.tier, row.framework, row.segment, row.length].join(
                  "-",
                )}
              >
                <td>
                  {assessmentTierNames[row.tier as AssessmentTier]} ·{" "}
                  {framework(row.framework)}
                </td>
                <td>
                  {String(row.segment)} · {String(row.length)}
                </td>
                <td>
                  {count(row.completed)} / {count(row.runs)}
                </td>
                <td>{count(row.interrupted)}</td>
                <td>
                  {row.median == null ? "—" : `${row.median}s / ${row.p90}s`}
                </td>
                <td>
                  {count(row.calls)} / {count(row.errors)}
                </td>
                <td>{row.cost == null ? "Not recorded" : usd(row.cost)}</td>
              </tr>
            ))}
          </Table>
          <h3>Assessment processing by origin and model</h3>
          <p className="fine-print">
            Period-wide model totals cover standard assessment calls, including
            tests and charged failures. Activity origin also includes feedback
            analysis.
          </p>
          <Table columns={["Activity origin", "Estimated AI cost"]}>
            {data.attribution.map((r) => (
              <tr key={String(r.class)}>
                <td>{String(r.class)}</td>
                <td>{usd(r.cost_usd)}</td>
              </tr>
            ))}
          </Table>
          <Table
            columns={[
              "Model",
              "Requests",
              "Input tokens",
              "Output tokens",
              "Estimated cost",
              "Errors / incomplete token records",
            ]}
          >
            {data.summary.map((r) => (
              <tr key={String(r.model)}>
                <td>{String(r.model)}</td>
                <td>{count(r.requests)}</td>
                <td>{count(r.input_tokens)}</td>
                <td>{count(r.output_tokens)}</td>
                <td>{usd(r.cost_usd)}</td>
                <td>
                  {count(r.errors)} / {count(r.missing_token_records)}
                </td>
              </tr>
            ))}
          </Table>
          <section className="founder-panel">
            <h3>Cost by assessment.</h3>
            <Table
              columns={[
                "Framework",
                "Assessments",
                "Completed",
                "Total cost",
                "Cost / completion",
              ]}
            >
              {data.frameworks.map((r) => (
                <tr key={String(r.framework)}>
                  <td>{framework(r.framework)}</td>
                  <td>{count(r.reviews)}</td>
                  <td>{count(r.completed)}</td>
                  <td>{usd(r.cost_usd)}</td>
                  <td>
                    {Number(r.completed)
                      ? usd(Number(r.cost_usd) / Number(r.completed))
                      : "—"}
                  </td>
                </tr>
              ))}
            </Table>
            <p>
              {count(data.documents.completed_documents)} documents have all
              three completed reviews. Total recorded cost:{" "}
              {usd(data.documents.cost_usd)}. Average:{" "}
              {Number(data.documents.completed_documents)
                ? usd(
                    Number(data.documents.cost_usd) /
                      Number(data.documents.completed_documents),
                  )
                : "—"}
              .
            </p>
            <p className="fine-print">
              Cost per completion includes unsuccessful attempts in the selected
              cohort. Shared preparation and historical legacy assessments are
              reported separately.
            </p>
          </section>
          <section className="founder-panel">
            <h3>Written feedback analysis.</h3>
            <p className="fine-print">
              Separate from assessments. Unconfirmed records represent reserved
              calls without a confirmed cost; they are not silently counted as
              zero-cost successes.
            </p>
            <Table
              columns={[
                "Model",
                "Requests",
                "Input / output tokens",
                "Recorded cost",
                "Errors / unconfirmed",
              ]}
            >
              {data.feedback.map((r) => (
                <tr key={String(r.model)}>
                  <td>{String(r.model)}</td>
                  <td>{count(r.requests)}</td>
                  <td>
                    {count(r.input_tokens)} / {count(r.output_tokens)}
                  </td>
                  <td>{usd(r.cost_usd)}</td>
                  <td>
                    {count(r.errors)} / {count(r.unconfirmed)}
                  </td>
                </tr>
              ))}
            </Table>
            <Link href="/admin">Feedback inbox &amp; model readiness →</Link>
          </section>
          <details className="founder-panel">
            <summary>Daily spend and errors</summary>
            <Table columns={["Day · Kampala", "Requests", "Cost", "Errors"]}>
              {data.daily.map((r) => (
                <tr key={String(r.day)}>
                  <td>
                    {new Date(String(r.day)).toLocaleDateString("en-GB", {
                      timeZone: "Africa/Kampala",
                    })}
                  </td>
                  <td>{count(r.requests)}</td>
                  <td>{usd(r.cost_usd)}</td>
                  <td>{count(r.errors)}</td>
                </tr>
              ))}
            </Table>
          </details>
        </>
      )}
    </>
  );
}
