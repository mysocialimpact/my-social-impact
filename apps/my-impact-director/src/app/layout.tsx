import { RuntimeError } from "@/components/runtime-error";
import { StartDock } from "@/components/start-dock";
import type { Metadata } from "next";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/dm-sans/800.css";
import "@fontsource/lora/400.css";
import "@fontsource/lora/400-italic.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import "./campaign.css";
import "./creative-home.css";
import "./account-journey.css";
import "./review-learning.css";
import "./contributions.css";
import "./publication.css";
import "./intelligence.css";
import "./feedback-learning.css";
import "./page-hero.css";
import "./signin-founder.css";
import "./art-direction.css";
import "./public-signoff.css";
import "./navigation.css";
import { PublicFeedback } from "@/components/feedback";
import { SessionProvider } from "@/components/session";
import { ActionShell } from "@/components/action-bar";
import { festiveChallenge } from "@/lib/challenge-season";
import { Header, Footer } from "@/components/shell";
import { CharityReportNavigation } from "@/components/charity-report-navigation";
import { WorkspaceTracker } from "@/components/workspace-tracker";
export const metadata: Metadata = {
  metadataBase: new URL("https://www.myimpactdirector.com"),
  title: {
    default: "My Impact Director — Expert impact management. For everyone.",
    template: "%s | My Impact Director",
  },
  description:
    "Bring a draft or published impact report. Discover what readers can learn from your evidence and return to practical feedback as your reporting develops.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <SessionProvider>
          <ActionShell>
            <CharityReportNavigation
              header={<Header festive={festiveChallenge()} />}
            />
            <div className="global-workspace report-workspace">
              <WorkspaceTracker />
            </div>
            <main id="main">{children}</main>
            <PublicFeedback />
            <CharityReportNavigation footer={<Footer />} />
            <StartDock />
            <RuntimeError />
          </ActionShell>
        </SessionProvider>
      </body>
    </html>
  );
}
