import { festiveChallenge } from "@/lib/challenge-season";
import Link from "next/link";
import { EngagementFeed } from "@/components/engagement-feed";
import { EngagementRefresh } from "@/components/engagement-refresh";
import { requireFounderPage } from "@/lib/founder-page";
import { FounderDashboard } from "@/components/founder-dashboard";
export const metadata = {
  title: "Founder Dashboard — My Impact Director",
  robots: { index: false, follow: false },
};
export default async function Page() {
  await requireFounderPage("/founder");
  return (
    <FounderDashboard
      festive={festiveChallenge()}
      notifications={
        <>
          <EngagementFeed />
          <EngagementRefresh />
          {process.env.MID_EXCELLENCE_ENABLED === "true" && (
            <>
              <Link className="button secondary" href="/excellence/staff">
                Excellence programmes
              </Link>
              <Link className="button secondary" href="/founder/migrations">
                Account migrations
              </Link>
            </>
          )}
        </>
      }
    />
  );
}
