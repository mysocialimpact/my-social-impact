import { PillarIcon } from "@/sie/components/PillarIcon";
import { ScoreRing } from "@/sie/components/ScoreRing";
import type { ReportDetail } from "@/sie/lib/models";
import { PILLARS } from "@/sie/lib/questions";

export function ReportContent({ report, meetingHref }: { report: ReportDetail; meetingHref: string }) {
  return <>
    <p className="team-note">Snapshot · Individual self-assessment · {report.contactName}. This report records the respondent’s own perspective.</p>
    <section className="report-hero"><ScoreRing score={report.overall} size="large" label="overall score" /><div><p className="eyebrow">{report.organisationName}</p><h1>{report.maturity}</h1><p style={{ lineHeight: 1.65, maxWidth: 750 }}>{report.commentary}</p><div className="report-meta"><span>Social Impact Maturity Assessment</span><span>{new Date(report.generatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span><span>Assessment report v1</span></div></div></section>
    <p className="team-note"><a href="/reviews#diagnostic">Continue to Diagnostic Lite · Choose a free questionnaire →</a></p>
    <section className="panel" style={{ marginBottom: 18 }}><div className="panel-header"><h2>Your five pillars</h2><span>Score out of 5</span></div><div className="pillar-scores">{report.pillarScores.map((item) => { const pillar = PILLARS.find((value) => value.key === item.pillar)!; return <div className="pillar-score-row" key={item.pillar}><PillarIcon pillar={item.pillar} size="small" /><strong>{pillar.label}</strong><div className="score-track"><i style={{ width: `${item.score * 20}%` }} /></div><b>{item.score.toFixed(1)}</b></div>; })}</div></section>
    <section className="report-grid">
      <div className="panel"><div className="panel-header"><h2>Key strengths</h2><span className="status status-active">Build on these</span></div><ol className="insight-list">{report.strengths.map((item) => <li key={item.id}><strong>{item.statement}</strong><span>{item.meaning}</span></li>)}</ol></div>
      <div className="panel"><div className="panel-header"><h2>Priority opportunities</h2><span className="status status-demo">Focus here</span></div><ol className="insight-list">{report.opportunities.map((item) => <li key={item.id}><strong>{item.statement}</strong><span>{item.meaning}</span></li>)}</ol></div>
    </section>
    <section className="next-step" id="review"><p className="eyebrow">Explore your Snapshot</p><h2>What sits behind your answers?</h2><p>This is your perspective. It provides no independent assurance of practice or outcomes. Further reflection may change a rating even when practice has stayed the same.</p><a className="button button-orange" href="/reviews#diagnostic">Choose a Diagnostic Lite pillar →</a><p>Choose any pillar, then talk it through with Pinky. Your first interview is free. You can also speak to us straight away.</p><a href={meetingHref}>Book a conversation with My Social Impact</a><p><a href="/bespoke-solutions?from=maturity#conversation">Need a practical way to track progress? Explore a tool with Pinky · £50 kickoff →</a></p><p className="review-contact">Already booked? We look forward to speaking with you.</p></section>
  </>;
}
