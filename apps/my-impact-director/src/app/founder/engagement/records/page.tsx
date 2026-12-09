import Link from "next/link";
import { notFound } from "next/navigation";
import { founderDrilldown, drilldownLabels } from "@/lib/founder-data";
import { readScope, scopeLabels } from "@/lib/founder-filters";
import { requireFounderPage } from "@/lib/founder-page";
import { engagementTime } from "@/lib/engagement-options";
import { frameworkNames, type Framework } from "@/lib/rubric";
export default async function Records({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const p = await searchParams,
    scope = readScope(p.scope ?? null),
    metric = p.metric as keyof typeof drilldownLabels,
    framework = Object.hasOwn(frameworkNames, p.framework || "")
      ? p.framework!
      : "",
    page = Math.max(1, Math.min(1000000, Math.floor(Number(p.page) || 1)));
  const url = (n: number) =>
    "/founder/engagement/records?" +
    new URLSearchParams({
      scope,
      metric: metric || "",
      framework,
      page: String(n),
    });
  await requireFounderPage(url(page));
  if (!Object.hasOwn(drilldownLabels, metric)) notFound();
  const rows = await founderDrilldown(scope, metric, framework, page);
  return (
    <div className="crm">
      <header className="crm-head">
        <Link href="/founder">← Founder dashboard</Link>
        <h1>{drilldownLabels[metric]}</h1>
        <p>
          {scopeLabels[scope]}
          {framework ? " · " + frameworkNames[framework as Framework] : ""}
        </p>
      </header>
      <main className="crm-content">
        <p>
          {rows.length
            ? String(rows[0].total) + " matching records"
            : "No matching records"}{" "}
          · Times in Kampala
        </p>
        {rows.map((r) => (
          <article key={String(r.key)} className="crm-entry">
            {r.href ? (
              <Link href={String(r.href)}>
                <strong>{String(r.label || "Open record")} →</strong>
              </Link>
            ) : (
              <strong>{String(r.label || "Record unavailable")}</strong>
            )}
            <small>
              {engagementTime(r.at)} · {String(r.detail || "")}
            </small>
          </article>
        ))}
        <nav className="crm-pagination">
          {page > 1 && <Link href={url(page - 1)}>← Previous</Link>}
          {Number(rows[0]?.total) > page * 40 && (
            <Link href={url(page + 1)}>Next →</Link>
          )}
        </nav>
      </main>
    </div>
  );
}
