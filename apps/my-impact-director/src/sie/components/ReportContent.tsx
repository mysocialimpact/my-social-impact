import { PillarIcon } from "@/sie/components/PillarIcon";
import { ScoreRing } from "@/sie/components/ScoreRing";
import type { ReportDetail } from "@/sie/lib/models";
import { PILLARS } from "@/sie/lib/questions";

export function ReportContent({ report, meetingHref }: { report: ReportDetail; meetingHref: string }) {
  return <>
    <p className="team-note">Individual assessment · {report.contactName}. This report records the respondent’s own perspective.</p>
    <section className="report-hero"><ScoreRing score={report.overall} size="large" label="overall score" /><div><p className="eyebrow">{report.organisationName}</p><h1>{report.maturity}</h1><p style={{ lineHeight: 1.65, maxWidth: 750 }}>{report.commentary}</p><div className="report-meta"><span>Social Impact Maturity Assessment</span><span>{new Date(report.generatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span><span>Assessment report v1</span></div></div></section>
    <section className="panel" style={{ marginBottom: 18 }}><div className="panel-header"><h2>Your five pillars</h2><span>Score out of 5</span></div><div className="pillar-scores">{report.pillarScores.map((item) => { const pillar = PILLARS.find((value) => value.key === item.pillar)!; return <div className="pillar-score-row" key={item.pillar}><PillarIcon pillar={item.pillar} size="small" /><strong>{pillar.label}</strong><div className="score-track"><i style={{ width: `${item.score * 20}%` }} /></div><b>{item.score.toFixed(1)}</b></div>; })}</div></section>
    <section className="report-grid">
      <div className="panel"><div className="panel-header"><h2>Key strengths</h2><span className="status status-active">Build on these</span></div><ol className="insight-list">{report.strengths.map((item) => <li key={item.id}><strong>{item.statement}</strong><span>{item.meaning}</span></li>)}</ol></div>
      <div className="panel"><div className="panel-header"><h2>Priority opportunities</h2><span className="status status-demo">Focus here</span></div><ol className="insight-list">{report.opportunities.map((item) => <li key={item.id}><strong>{item.statement}</strong><span>{item.meaning}</span></li>)}</ol></div>
    </section>
    <section className="next-step" id="review"><p className="eyebrow">Your 30-minute review</p><h2>{report.recommendation}</h2><p>This assessment is a subjective starting point, not a formal audit. You can request a complimentary 30-minute conversation with My Social Impact to interpret your results and agree the right next move.</p><p><strong>The assessment shows where you are. The Diagnostic helps us understand why and what to do next.</strong> Deeper work can explore supporting evidence, strengths, gaps, priorities and areas needing investigation, before shaping practical actions and an improvement plan.</p><a className="button button-orange" href={meetingHref}>Book a conversation with My Social Impact</a><p><a href="/bespoke-solutions?from=maturity#conversation">Need a practical way to track progress? Explore a tool with Pinky · £50 kickoff →</a></p><p className="review-contact">Already booked? We look forward to speaking with you.</p></section>
  </>;
}
