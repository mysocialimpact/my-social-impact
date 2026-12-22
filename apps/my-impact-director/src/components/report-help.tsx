"use client";

import { Arrow } from "./icons";
import { useState } from "react";
import { MARCUS_EMAIL, reportPrices } from "@/lib/services";
import s from "./report-help.module.css";

const enquiries = {
  report: [
    "Digitise my report",
    "I’d like to turn our existing impact report into an interactive online report.",
  ],
  sources: [
    "Bring my existing impact information to life",
    "I’d like to turn information from our website and documents into an interactive presentation or showcase.",
  ],
  creation: [
    "Create my next impact report",
    "I’d like to discuss creating a new impact report, including the evidence we’ll need.",
  ],
  digital: [
    "Bring your impact to life",
    "I’d like to discuss digitising our existing report or presenting information we already have online.",
  ],
  improvement: [
    "Improve my report",
    "I’d like to discuss the writing and design of our existing impact report.",
  ],
} as const;
type Topic = keyof typeof enquiries;

function mail(topic: Topic) {
  const [subject, message] = enquiries[topic];
  return `mailto:${MARCUS_EMAIL}?subject=${encodeURIComponent("My Impact Director — " + subject)}&body=${encodeURIComponent("Hi Marcus,\r\n\r\n" + message + " Could we talk about scope and cost?\r\n\r\nThanks,\r\n")}`;
}

export function TalkToMarcus({ topic }: { topic: Topic }) {
  const [status, setStatus] = useState("Copy email");
  async function copy() {
    try {
      await navigator.clipboard.writeText(MARCUS_EMAIL);
      setStatus("Copied ✓");
    } catch {
      setStatus("Select the address to copy it");
    }
  }
  return (
    <div className={s.contact}>
      <a
        className={s.talk}
        href={mail(topic)}
        aria-label={`Talk to Marcus — ${enquiries[topic][0]}`}
      >
        Talk to Marcus <Arrow diagonal />
      </a>
      <div className={s.address}>
        <a href={mail(topic)}>{MARCUS_EMAIL}</a>
        <button type="button" onClick={copy} aria-live="polite">
          {status}
        </button>
      </div>
    </div>
  );
}

export function CreationNote() {
  return (
    <aside className={s.note}>
      <div className={s.question}>Don’t have an impact report yet?</div>
      <div>We can create one for you.</div>
      <div>
        Impact report creation — <b>from {reportPrices.creation}</b>.
      </div>
      <div>Contact Marcus directly to discuss your report.</div>
      <TalkToMarcus topic="creation" />
    </aside>
  );
}

export function ReportHelp({
  progress = false,
  digitalOnly = false,
}: {
  progress?: boolean;
  digitalOnly?: boolean;
}) {
  return (
    <aside className={s.panel}>
      <div>
        <h2>
          {progress
            ? "Make more of your impact reporting."
            : "Bring your impact to life."}
        </h2>
        {!progress && (
          <div className={s.intro}>
            Turn your report, website or documents into an interactive online
            report, presentation or showcase.
            {digitalOnly && <b> From {reportPrices.digital}.</b>}
          </div>
        )}
        <TalkToMarcus topic="digital" />
      </div>
      {!digitalOnly && (
        <div className={s.options}>
          {(["report", "sources", "creation"] as const).map((topic) => (
            <a key={topic} href={mail(topic)}>
              <span>{enquiries[topic][0]}</span>
              <b>
                from{" "}
                {topic === "creation"
                  ? reportPrices.creation
                  : reportPrices.digital}{" "}
                <Arrow diagonal />
              </b>
            </a>
          ))}
        </div>
      )}
    </aside>
  );
}
