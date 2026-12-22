import Link from "next/link";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { query, transaction } from "@/lib/db";
import { requireFounderPage } from "@/lib/founder-page";
import { funderDirectoryUrl, outreachStatuses } from "@/lib/founder-outreach";

type Prospect = {
  id: string;
  organisation: string;
  geography: string;
  funder_type: string;
  priority: number;
  rationale: string;
  contact_url: string;
  source_url: string;
  additional_sources: string[];
  next_step: string;
  status: string;
};

async function updateStatus(form: FormData) {
  "use server";
  const actor = await requireFounderPage(funderDirectoryUrl);
  const id = z.uuid().parse(form.get("id"));
  const status = z.enum(outreachStatuses).parse(form.get("status"));
  await transaction(async (c) => {
    const changed = await c.query(
      "UPDATE director.founder_prospects SET status=$2 WHERE id=$1 AND segment='funders' AND status<>$2 RETURNING id",
      [id, status],
    );
    if (changed.rowCount) {
      await c.query(
        "INSERT INTO director.audit(actor_id,action,resource_id,metadata) VALUES($1,'prospect-status-updated',$2,$3)",
        [actor.id, id, JSON.stringify({ status })],
      );
    }
  });
  revalidatePath("/founder/people");
}

export async function FounderFunders({
  filters,
}: {
  filters: Record<string, string | undefined>;
}) {
  await requireFounderPage(funderDirectoryUrl);
  const rows = await query<Prospect>(
    "SELECT id,organisation,geography,funder_type,priority,rationale,contact_url,source_url,additional_sources,next_step,status FROM director.founder_prospects WHERE segment='funders' ORDER BY priority, organisation",
  );
  const groups = [
    { key: "geography", label: "Geographic focus", options: ["UK", "Uganda"] },
    {
      key: "funder_type",
      label: "Organisation type",
      options: [...new Set(rows.map((r) => r.funder_type))].sort(),
    },
    { key: "status", label: "Outreach status", options: outreachStatuses },
  ] as const;
  const visible = rows.filter((r) =>
    groups.every(({ key }) => !filters[key] || r[key] === filters[key]),
  );
  return (
    <div className="crm">
      <header className="crm-head">
        <Link href="/founder">← Founder Dashboard</Link>
        <h1>
          Funders &amp; <em>investors.</em>
        </h1>
        <p>
          Organisation prospects based in or funding work in the UK and Uganda,
          including intermediaries and ecosystem partners.
        </p>
        <Link href="/founder/people">People &amp; Clients directory →</Link>
      </header>
      <form className="crm-filters">
        <input type="hidden" name="segment" value="funders" />
        {groups.map(({ key, label, options }) => (
          <label key={key}>
            <span id={`filter-${key}`}>{label}</span>
            <select
              aria-labelledby={`filter-${key}`}
              name={key}
              defaultValue={filters[key] || ""}
            >
              <option value="">All</option>
              {options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
        <button className="button primary">Filter</button>
        <Link href={funderDirectoryUrl}>Clear filters</Link>
      </form>
      <section className="crm-content">
        <h2>
          {visible.length} matching{" "}
          {visible.length === 1 ? "organisation" : "organisations"}
        </h2>
        {visible.map((r) => (
          <article className="crm-entry" key={r.id}>
            <h3>{r.organisation}</h3>
            <strong>
              {r.geography} · {r.funder_type} · Priority {r.priority}
            </strong>
            <p>{r.rationale}</p>
            <p>
              <strong>Next step</strong> · {r.next_step}
            </p>
            <p>
              <a href={r.contact_url}>Official contact</a> ·{" "}
              <a href={r.source_url}>Organisation source</a>
              {r.additional_sources.map((url) => (
                <span key={url}>
                  {" "}
                  · <a href={url}>Source ({new URL(url).hostname})</a>
                </span>
              ))}
            </p>
            <small>Recorded status · {r.status}</small>
            <form className="crm-prospect-status" action={updateStatus}>
              <input type="hidden" name="id" value={r.id} />
              <label>
                Outreach status for {r.organisation}{" "}
                <select name="status" defaultValue={r.status}>
                  {outreachStatuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <button className="text-link">Save status</button>
            </form>
          </article>
        ))}
      </section>
    </div>
  );
}
