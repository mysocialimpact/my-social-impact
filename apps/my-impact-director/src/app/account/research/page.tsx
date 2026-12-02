import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { identity } from "@/lib/auth";
import { AppError } from "@/lib/security";
import { query } from "@/lib/db";
import { ImpactForm } from "@/components/impact-form";
import { setResearchPermission } from "@/lib/impact-actions";
import { consentVersion } from "@/lib/impact-definitions";
import "../../impact/impact.css";
export const metadata = {
  title: "Research permissions",
  robots: { index: false, follow: false },
};
export default async function Research({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; from?: string }>;
}) {
  const params = await searchParams;
  const login =
    params.from === "sorp2026"
      ? "/login?next=/account/research&from=sorp2026"
      : "/login?next=/account/research";
  const user = await identity(
    new Request("https://www.myimpactdirector.com/account/research", {
      headers: await headers(),
    }),
  ).catch((e) => {
    if (e instanceof AppError && e.status === 401) redirect(login);
    throw e;
  });
  if (user.anonymous || !user.emailVerified)
    return (
      <div className="impact-workspace">
        <h1>Research permissions</h1>
        <p>Use a verified sign-in to manage permission for your reports.</p>
        <Link href={login}>Verify your account</Link>
      </div>
    );
  const page = Math.min(
    1000000,
    Math.max(1, Math.floor(Number(params.page) || 1)),
  );
  const rows = await query<{
    id: string;
    title: string;
    permission: string | null;
    granted: boolean;
    version: number;
  }>(
    `SELECT r.id,r.title,p.id AS permission,p.granted,p.version FROM director.reports r JOIN director.users u ON u.id=r.owner_id
 LEFT JOIN LATERAL(SELECT id,granted,version FROM director.impact_permissions WHERE report_id=r.id AND scope='aggregate-research-and-benchmarking' ORDER BY id DESC LIMIT 1)p ON true
 WHERE coalesce(u.canonical_owner_id,u.id)=$1 ORDER BY r.created_at DESC,r.id LIMIT 21 OFFSET $2`,
    [user.id, (page - 1) * 20],
  );
  return (
    <div className="impact-workspace">
      <Link href="/account">← Your account</Link>
      <h1>Research permissions.</h1>
      <p>
        Choose separately for each report. You can allow its assessment scores,
        framework, methodology version, reporting period and broad organisation
        characteristics to contribute to anonymised, aggregated research and
        sector benchmarks. Report text, names and individual results stay
        private.
      </p>
      <p>
        Participation is optional and separate from marketing. Your choice has
        no effect on your free review. Withdrawal excludes the report from
        future analysis. Already published non-identifiable aggregates cannot be
        withdrawn. Giving permission does not guarantee inclusion.
      </p>
      {rows.length === 0 && (
        <p>
          No reports on this page.{" "}
          <Link href="/review">Start a free review →</Link>
        </p>
      )}
      {rows.slice(0, 20).map((r) => {
        const granted = r.granted && r.version === consentVersion;
        return (
          <section key={r.id}>
            <h2>{r.title}</h2>
            <p>
              {granted
                ? "Permission granted"
                : r.permission
                  ? "No current permission"
                  : "Permission has not been given"}{" "}
              · Aggregate research and benchmarking · Version {consentVersion}
            </p>
            <ImpactForm
              action={setResearchPermission}
              submit={
                granted
                  ? "Withdraw permission"
                  : "Allow aggregate research for this report"
              }
            >
              <input type="hidden" name="report" value={r.id} />
              <input
                type="hidden"
                name="previous"
                value={r.permission || "0"}
              />
              <input
                type="hidden"
                name="decision"
                value={granted ? "withdraw" : "grant"}
              />
            </ImpactForm>
          </section>
        );
      })}
      {page > 1 && <Link href={`?page=${page - 1}`}>← Previous reports </Link>}
      {rows.length > 20 && (
        <Link href={`?page=${page + 1}`}>Next reports →</Link>
      )}
    </div>
  );
}
