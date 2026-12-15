import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFounderPage } from "@/lib/founder-page";
import { excellenceEnabled } from "@/sie/lib/auth";
import { getOrganisationSummaries } from "@/sie/lib/database";

export const dynamic = "force-dynamic";

export default async function ExcellenceStaffPage() {
  if (!excellenceEnabled()) notFound();
  await requireFounderPage("/excellence/staff");
  const organisations = await getOrganisationSummaries();
  return (
    <main className="page-wrap account-page">
      <header className="page-title">
        <div><p className="eyebrow">Founder workspace</p><h1>Social Impact Excellence</h1></div>
        <Link href="/founder">Back to Founder Workspace</Link>
      </header>
      <section className="panel">
        <h2>New MID Excellence organisations</h2>
        {organisations.length ? <ul>{organisations.map((item) => (
          <li key={item.id}>
            <Link href={`/excellence/staff/${item.slug}`}>{item.name}</Link>
            {" · "}{item.assessmentCount} completed · {item.stage}
          </li>
        ))}</ul> : <p>No organisations yet.</p>}
      </section>
    </main>
  );
}
