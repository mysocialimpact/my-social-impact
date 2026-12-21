import { requireFounderPage } from "@/lib/founder-page";
import { authorization } from "@/lib/bi/byoi-auth";
import { Consent } from "../byoi";
import "../style.css";
export default async function Connect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams))
    if (typeof v === "string") p.set(k, v);
  let write = false;
  try {
    write = authorization(p);
  } catch {
    return (
      <main className="bi">
        <h1>Start this connection in ChatGPT</h1>
        <a href="/founder/intelligence">Back to Business Intelligence</a>
      </main>
    );
  }
  await requireFounderPage("/founder/intelligence/connect?" + p);
  return (
    <main className="bi">
      <section className="bi-panel">
        <h1>Connect ChatGPT to Business Intelligence</h1>
        <p>
          ChatGPT can read private opportunities, report counts, contact names
          and draft emails, including recipients. This replaces the previous
          connection when linked. Revoke access from the dashboard header at any
          time.
        </p>
        <Consent params={p.toString()} writable={write} />
      </section>
    </main>
  );
}
