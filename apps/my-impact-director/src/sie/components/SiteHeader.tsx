import Link from "next/link";
import { currentUser } from "@/sie/lib/auth";
import { getAccountContexts, getOrganisationJourneyState } from "@/sie/lib/database";
import type { AccountType } from "@/sie/lib/models";
import { AccountContextSwitcher } from "./AccountContextSwitcher";
import { JourneyNavigation } from "./JourneyNavigation";
import { PublicMobileNavigation } from "./PublicMobileNavigation";

const ACCOUNT_LABELS: Record<AccountType, string> = {
  individual: "Individual account",
  organisation: "Organisation account",
  adviser: "Adviser account",
  founder: "Founder account"
};

function personRole(value: string | null | undefined) {
  if (!value) return "Member";
  return value.split(/[-_]/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export async function SiteHeader({ area = "public" }: { area?: "public" | "client" | "admin" }) {
  const user = area === "public" ? null : await currentUser();
  const founderView = area === "admin";
  const [contexts, journey] = user ? await Promise.all([
    getAccountContexts(user.id),
    area === "client" ? getOrganisationJourneyState(user.id, user.organisation_id) : Promise.resolve(null)
  ]) : [[], null];
  const accountType: AccountType | null = founderView ? "founder" : user?.organisation_type || null;
  const contextName = founderView ? "Social Impact Excellence" : user?.organisation_name || "Personal";
  const role = founderView ? (user?.role === "founder" ? "Platform Founder" : "Platform Administrator") : personRole(user?.member_role);
  const currentContextId = founderView || user?.active_context_type === "founder" ? "founder" : user?.organisation_id || "";

  const header = <header className={`site-header site-header-${area}${founderView ? " founder-header" : ""}`}>
      <div className="site-brand">
        {founderView ? <Link className="founder-wordmark" href="/founder" aria-label="The Ideas Shed — Social Impact Excellence Founder Centre"><img src="/brand/ideas-shed-logo.png" alt="" /><span><strong>THE IDEAS SHED</strong><small>Social Impact Excellence · Founder Centre</small></span></Link>
          : <Link className="approved-wordmark" href="/" aria-label="My Social Impact home"><img src="/sie/my-social-impact-wordmark.png" alt="My Social Impact" /></Link>}
        {!founderView && <span className="beta-mark" aria-label="Beta version">Beta</span>}
      </div>
      {user && accountType && <div className="account-identity" aria-label={`Current account: ${ACCOUNT_LABELS[accountType]}, ${contextName}`}>
        <div><strong>{ACCOUNT_LABELS[accountType]} <i aria-hidden="true">·</i> {contextName}</strong><span>{user.name} — {role}</span></div>
        <AccountContextSwitcher contexts={contexts} currentId={currentContextId} />
      </div>}
      <nav aria-label="Primary navigation" className={area === "public" ? "public-desktop-nav" : undefined}>
        {area === "public" && <><Link href="/excellence/snapshot" className="nav-demo">Maturity Assessment</Link><Link href="/access?mode=login" className="nav-switch">Login</Link></>}
        {area === "client" && <><Link href="/excellence/dashboard">Dashboard</Link><Link href="/excellence/assessments">Assessments</Link><Link href="/excellence/reports">Reports</Link><Link href="/excellence/account" className="nav-switch">Account</Link></>}
        {area === "admin" && <><Link href="/founder">Overview</Link><Link href="/founder/organisations">Organisations &amp; Users</Link><Link href="/founder/reports">Assessments</Link></>}
      </nav>
      {area === "public" && <PublicMobileNavigation />}
    </header>;

  return journey ? <div className="client-navigation-stack">{header}<JourneyNavigation journey={journey} /></div> : header;
}
