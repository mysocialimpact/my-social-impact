import Link from "next/link";
import { engagementNotices } from "@/lib/founder-engagement";
import { engagementTime } from "@/lib/engagement-options";
export function engagementHref(row: Record<string, unknown>) {
  return row.review
    ? "/founder/engagement/" + row.review
    : "/founder/people/" + encodeURIComponent(String(row.person));
}
export async function EngagementFeed() {
  const rows = await engagementNotices();
  return (
    <section className="founder-panel engagement-feed">
      <h2>Customer notifications</h2>
      {rows.length ? (
        <ol className="crm-history">
          {rows.map((r, i) => (
            <li key={i}>
              <time>{engagementTime(r.at)}</time>
              <Link href={engagementHref(r)}>
                {String(r.label)} · {String(r.org || "Open record")} →
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p>No qualifying customer activity in the past 30 days.</p>
      )}
    </section>
  );
}
