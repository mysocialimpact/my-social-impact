import Link from "next/link";
import { requireFounderPage } from "@/lib/founder-page";
import { consultationCodes } from "@/lib/consultation-promotions";
import { ConsultationCodeForm } from "@/components/consultation-code-form";
import { money } from "@/lib/review-offers";
import "../directory.css";
import "./promos.css";
export const metadata = { title: "Consultation promo codes · Founder" };
export default async function PromoCodes() {
  await requireFounderPage("/founder/promo-codes");
  const codes = await consultationCodes();
  return (
    <main className="crm promo-admin">
      <header className="crm-head">
        <Link href="/founder">← Founder Dashboard</Link>
        <h1>Consultation promo codes</h1>
        <p>
          Set the discount on the £149 consultation. Customers still pay £50
          when they book.
        </p>
      </header>
      <div className="crm-content">
        <details className="promo-create">
          <summary>Add a promo code</summary>
          <ConsultationCodeForm />
        </details>
        {codes.map((c) => (
          <details key={c.code}>
            <summary>
              <strong>{c.code}</strong>
              <span>
                {money(c.discount_pence)} off ·{" "}
                {c.active ? "Enabled" : "Paused"} · {c.redeemed} used
                {c.max_redemptions !== null
                  ? " of " + c.max_redemptions
                  : ""} · {c.reserved} reserved
              </span>
            </summary>
            <ConsultationCodeForm
              key={[
                c.discount_pence,
                c.active,
                c.max_redemptions,
                c.eligibility,
                c.starts_at.toISOString(),
                c.ends_at?.toISOString(),
              ].join("|")}
              code={{
                ...c,
                starts_at: c.starts_at.toISOString(),
                ends_at: c.ends_at?.toISOString() ?? null,
              }}
            />
          </details>
        ))}
      </div>
    </main>
  );
}
