import { AccountOverview } from "@/components/account-overview";
import { paidLevels } from "@/lib/review-proposition";

export const metadata = { title: "Your account" };
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  return (
    <>
      <AccountOverview
        upgrades={
          <dl className="account-offer-list">
            {paidLevels
              .filter((l) => l.key === "ultimate")
              .map((level) => (
                <div key={level.key}>
                  <dt>{level.name}</dt>
                  <dd>{level.outcome}</dd>
                  <dd className="account-price">£29 per report</dd>
                </div>
              ))}
          </dl>
        }
      />
      {process.env.MID_EXCELLENCE_ENABLED === "true" && (
        <section className="about-frame">
          <h2>Social Impact Excellence</h2>
          <p>
            <a href="/excellence/dashboard">Open your Excellence workspace</a>
            {" · "}<a href="/excellence/account">Manage team and permissions</a>
          </p>
        </section>
      )}
    </>
  );
}
