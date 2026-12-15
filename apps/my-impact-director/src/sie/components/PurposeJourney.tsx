import { PURPOSE_STAGES } from "@/sie/lib/purpose";

export function PurposeJourney({ status, compact = false }: { status: string; compact?: boolean }) {
  const assessmentComplete = status === "assessment_complete" || status === "complete";
  const evidenceComplete = status === "complete";
  return <div className={`purpose-journey ${compact ? "purpose-journey-compact" : ""}`} aria-label="Purpose pathway progress">
    {PURPOSE_STAGES.map((stage, index) => {
      const complete = index === 0 ? assessmentComplete : index === 1 ? evidenceComplete : false;
      const current = index === 0 ? !assessmentComplete : index === 1 ? assessmentComplete && !evidenceComplete : false;
      return <article className={`purpose-stage ${complete ? "is-complete" : current ? "is-current" : !stage.available ? "is-future" : ""}`} key={stage.title}>
        <span>{complete ? "✓" : String(index + 1).padStart(2, "0")}</span>
        <h3>{stage.title}</h3>
        {!compact && <p>{stage.description}</p>}
        <small>{complete ? "Complete" : current ? "Active" : stage.available ? "Available" : "Coming Soon"}</small>
      </article>;
    })}
  </div>;
}
