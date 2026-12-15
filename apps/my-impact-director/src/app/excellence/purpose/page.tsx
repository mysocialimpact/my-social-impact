import Link from "next/link";
import { redirect } from "next/navigation";
import { PillarIcon } from "@/sie/components/PillarIcon";
import { PurposeJourney } from "@/sie/components/PurposeJourney";
import { SiteHeader } from "@/sie/components/SiteHeader";
import { requireClient } from "@/sie/lib/auth";
import { getPurposeWorkspace, userHasActivePillar, userHasCompletedSnapshot } from "@/sie/lib/database";

export const dynamic = "force-dynamic";

const futureFeatures = [
  ["Additional Participants", "Invite multiple stakeholders and compare perspectives across the organisation."],
  ["Stakeholder Survey Module", "Gather structured insight from people connected to your purpose."],
  ["Interview Analysis", "Bring stakeholder interview themes into the diagnostic."],
  ["Purpose Diagnostic Report", "Receive an expert-reviewed view of strengths, gaps and priorities."],
  ["Purpose Blueprint", "Translate the diagnostic into a practical management blueprint."],
  ["Leadership Pillar", "Build leadership ownership and accountability."],
  ["Data Pillar", "Use evidence and insight to guide better decisions."],
  ["Delivery Pillar", "Connect purpose to effective programmes and outcomes."],
  ["Communication Pillar", "Engage stakeholders and communicate impact clearly."]
];

export default async function PurposePage() {
  const user = await requireClient("/excellence/purpose");
  if (!await userHasCompletedSnapshot(user.id, user.organisation_id) || !await userHasActivePillar(user.id, "purpose", user.organisation_id)) redirect("/excellence/dashboard");
  const workspace = await getPurposeWorkspace(user.id, user.organisation_id);
  if (!workspace) redirect("/excellence/dashboard");
  const assessmentComplete = workspace.status === "assessment_complete" || workspace.status === "complete";
  const primaryHref = assessmentComplete ? "/excellence/purpose/evidence" : "/excellence/purpose/assessment";
  const primaryLabel = assessmentComplete ? workspace.status === "complete" ? "Review completed pathway" : "Continue to Supporting Evidence" : workspace.status === "draft" ? "Continue Purpose Assessment" : "Begin Purpose Assessment";
  return <div className="app-shell"><SiteHeader area="client" /><main>
    <section className="pathway-hero purpose-landing-hero"><div><p className="eyebrow">Pillar 01 · Purpose</p><h1>Define the change you <em>exist to create.</em></h1><p>Purpose is the foundation of Social Impact Excellence. Organisations with a clear purpose are better able to make decisions, align teams and create positive impact.</p><div className="hero-actions"><Link className="button button-orange" href={primaryHref}>{primaryLabel}</Link><Link className="button button-secondary" href="/excellence/dashboard">Return to dashboard</Link></div></div><div className="purpose-hero-icon"><PillarIcon pillar="purpose" size="large" /></div></section>
    <section className="section purpose-introduction"><div className="section-heading"><div><p className="eyebrow">A guided diagnostic</p><h2>Technology with <em>expert review.</em></h2></div><div><p>This diagnostic assesses the maturity of your organisation&apos;s purpose through structured questions, supporting evidence and expert review by My Social Impact.</p><p>At the end of the full process, your organisation will receive a Purpose Maturity Score out of five stars. The results will inform future diagnostic work and the development of a Purpose Blueprint.</p><blockquote>This is not an automated assessment. My Social Impact provides support, review and challenge throughout the process.</blockquote></div></div>
      <div className="purpose-benefits"><article><strong>01</strong><h3>Make clearer decisions</h3><p>Use purpose as a practical filter for strategic choices.</p></article><article><strong>02</strong><h3>Align your team</h3><p>Create a shared understanding of why your organisation exists.</p></article><article><strong>03</strong><h3>Strengthen your impact</h3><p>Connect organisational intent to people, outcomes and evidence.</p></article></div>
    </section>
    <section className="section section-grey"><div className="section-heading"><div><p className="eyebrow">Your Purpose workflow</p><h2>From assessment to <em>Blueprint.</em></h2></div><p>The first two stages are active in Version 1. Future expert-led stages stay visible so you can see the complete journey ahead.</p></div><PurposeJourney status={workspace.status} />{workspace.score !== null && <div className="purpose-score-summary"><div><span>Preliminary self-assessment</span><strong>{workspace.score.toFixed(1)} <small>/ 5</small></strong></div><p><b>{workspace.maturity}</b><br />This score remains subject to MSI evidence review and challenge.</p></div>}</section>
    <section className="section"><div className="section-heading"><div><p className="eyebrow">What comes next</p><h2>Future capability, <em>kept visible.</em></h2></div><p>These modules are planned but disabled. Their visibility shows how today&apos;s Purpose work will connect to the broader Social Impact Excellence system.</p></div><div className="future-feature-grid">{futureFeatures.map(([title, description]) => <article key={title}><span className="status status-muted">Coming Soon</span><h3>{title}</h3><p>{description}</p></article>)}</div></section>
    <section className="section final-cta"><p className="eyebrow">Your next step</p><h2>Build purpose with <em>support around you.</em></h2><p>The platform guides the process. My Social Impact helps identify evidence, gather perspectives, conduct stakeholder interviews and challenge your thinking at key moments.</p><Link className="button button-orange" href={primaryHref}>{primaryLabel}</Link></section>
  </main></div>;
}
