import { AccountOverview } from "@/components/account-overview";
import { publicPricing } from "@/lib/public-pricing";
import { paidLevels } from "@/lib/review-proposition";
import { money } from "@/lib/review-offers";

export const metadata = { title: "Your account" };
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  const terms = await publicPricing();
  return (
    <>
    <AccountOverview
      upgrades={
        <dl className="account-offer-list">
          {paidLevels.map((level) => (
            <div key={level.key}>
              <dt>{level.name}</dt>
              <dd>{level.outcome}</dd>
              <dd className="account-price">
                {terms
                  ? money(terms.suggested[level.key]) + " suggested"
                  : "Enquire"}
              </dd>
            </div>
          ))}
        </dl>
      }
    />
    {process.env.NODE_ENV !== "production" && process.env.SIE_FRESH_DATABASE_URL && (
      <section className="about-frame">
        <h2>Social Impact Excellence</h2>
        <p><a href="/excellence/dashboard">Open your Excellence workspace</a></p>
      </section>
    )}
    </>
  );
}
