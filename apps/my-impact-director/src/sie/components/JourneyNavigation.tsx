"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OrganisationJourneyState } from "@/sie/lib/models";

type Stage = {
  number: string;
  shortLabel: string;
  title: string;
  description: string;
};

const STAGES: Stage[] = [
  {
    number: "01",
    shortLabel: "Maturity",
    title: "Maturity Assessment",
    description: "A subjective snapshot of organisational maturity, based on the perspectives of team members."
  },
  {
    number: "02",
    shortLabel: "Lite",
    title: "Diagnostic Lite",
    description: "Choose one of five free questionnaires. Explore your answers with Pinky and save editable notes. The first interview is free per account."
  },
  {
    number: "03",
    shortLabel: "Deep Dive",
    title: "Diagnostic Deep Dive",
    description: "A human-led investigation of perspectives, evidence and organisational context. You can also ask Marcus for a light-touch review."
  },
  {
    number: "04",
    shortLabel: "Blueprint",
    title: "Blueprint",
    description: "A tailored plan identifying strengths, gaps and the improvements required to achieve excellence."
  },
  {
    number: "05",
    shortLabel: "Roadmap",
    title: "Roadmap",
    description: "The blueprint translated into practical priorities, responsibilities, milestones and realistic timescales."
  },
  {
    number: "06",
    shortLabel: "Improve",
    title: "Continuous Improvement",
    description: "Measuring progress, learning, strengthening evidence and continually improving social impact over time."
  }
];

function joiningNames(names: string[]) {
  if (names.length < 2) return names[0] || "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function JourneyNavigation({ journey }: { journey: OrganisationJourneyState }) {
  const [openStage, setOpenStage] = useState<number | null>(null);
  const incomplete = journey.completedResponses < journey.expectedResponses;
  const diagnosticAvailable = journey.activePillars.length > 0;
  const currentStage = incomplete ? 0 : 1;

  const outstandingNames = journey.outstandingParticipants.map((participant) => participant.name);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenStage(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, []);

  function stageStatus(index: number) {
    if (index === 0) return `${journey.completedResponses}/${journey.expectedResponses || 0} · ${journey.completionPercent}%`;
    if (index === 1) return "Free questionnaires";
    return index===5?"Ongoing":"Human-led";
  }

  function previewStatus(index: number) {
    if (index === 0) {
      if (!journey.expectedResponses) return "No confirmed participants yet.";
      if (!incomplete) return `All ${journey.expectedResponses} confirmed responses are complete.`;
      return `${journey.completedResponses} of ${journey.expectedResponses} confirmed responses are complete. ${joiningNames(outstandingNames)} ${outstandingNames.length === 1 ? "is" : "are"} still expected, so the snapshot remains provisional.`;
    }
    if(index===1)return "Your answers are saved in My Progress. Interviews provide context without rescoring.";
    return "Discuss this stage directly with our team at any time.";
  }

  return <nav className="journey-navigation" aria-label="Social Impact Excellence journey">
    <div className="journey-navigation-label"><span>Journey to excellence</span><strong>{incomplete ? "Building our starting point" : diagnosticAvailable ? "Diagnostic in progress" : "Starting point complete"}</strong></div>
    <div className="journey-stage-scroller">
      {STAGES.map((stage, index) => <button
        type="button"
        className={`journey-stage-tab${index === currentStage ? " is-current" : ""}${index > 1 ? " is-future" : ""}`}
        aria-expanded={openStage === index}
        aria-controls="journey-stage-preview"
        onClick={() => setOpenStage((current) => current === index ? null : index)}
        key={stage.number}
      ><span>{stage.number}</span><b>{stage.shortLabel}</b><small>{stageStatus(index)}</small></button>)}
    </div>
    {openStage !== null && <section className="journey-stage-preview" id="journey-stage-preview" aria-live="polite">
      <div><p className="eyebrow">{STAGES[openStage].number} · The journey to excellence</p><h2>{STAGES[openStage].title}</h2><p>{STAGES[openStage].description}</p></div>
      <div className="journey-preview-status"><strong>{openStage === currentStage ? "Current position" : openStage > 1 ? "Future stage" : "Stage status"}</strong><p>{previewStatus(openStage)}</p><div className="journey-preview-actions">
        {openStage === 0 && <><Link href="/excellence/dashboard#collective-maturity">View collective results</Link><Link href="/excellence/assessments">Assessment history</Link></>}
        {openStage === 1 && <Link href="/reviews#diagnostic">Choose a pillar →</Link>}
        <a href="mailto:marcus@mysocialimpact.org">Ask Marcus ↗</a>
        <button type="button" onClick={() => setOpenStage(null)}>Close</button>
      </div></div>
    </section>}
  </nav>;
}
