import Link from "next/link";
import type { ReactNode } from "react";
import {
  labApi,
  labPath,
  type LabAsset,
  type LabJournal,
} from "@/lib/assessment-lab-types";
import { kampala } from "@/lib/assessment-lab-format";

const sections = [
  ["production", "Production configuration"],
  ["library", "Document library"],
  ["experiments", "Experiments"],
  ["compare", "Compare"],
  ["commercial", "Commercial model"],
  ["proposed", "Proposed configurations"],
  ["history", "Configuration history"],
  ["journal", "Research journal"],
];
export function LabShell({
  children,
  subpage = false,
}: {
  children: ReactNode;
  subpage?: boolean;
}) {
  return (
    <div className="assessment-lab">
      <nav aria-label="Founder breadcrumb" className="lab-breadcrumb">
        <Link href="/founder">Founder Dashboard</Link>
        <span aria-hidden="true">/</span>
        {subpage ? (
          <Link href={labPath}>Assessment Lab</Link>
        ) : (
          <span aria-current="page">Assessment Lab</span>
        )}
      </nav>
      {children}
    </div>
  );
}
export function LabNav() {
  return (
    <nav className="lab-nav" aria-label="Assessment Lab sections">
      {sections.map(([id, label]) => (
        <a href={`#${id}`} key={id}>
          {label}
        </a>
      ))}
    </nav>
  );
}
export function LabSection({
  id,
  kicker,
  title,
  children,
}: {
  id: string;
  kicker?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="lab-section" id={id}>
      <header>
        {kicker && <p className="lab-eyebrow">{kicker}</p>}
        <h2>{title}</h2>
      </header>
      {children}
    </section>
  );
}
export function AssetList({ items }: { items: LabAsset[] }) {
  if (!items.length) return <p>No files have been attached to this record.</p>;
  return (
    <ul className="lab-assets">
      {items.map((a) => (
        <li key={a.id}>
          <div>
            <strong>{a.name}</strong>
            <small>
              {a.kind}
              {a.available && a.size
                ? ` · ${(a.size / 1_000_000).toFixed(2)} MB`
                : ""}
            </small>
          </div>
          {a.available ? (
            <a href={`${labApi}/assets/${a.id}`}>Download original ↓</a>
          ) : (
            <span className="lab-status" data-status="proposed">
              Awaiting source file
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
export function JournalEntries({ entries }: { entries: LabJournal[] }) {
  if (!entries.length) return <p>No research entries have been recorded.</p>;
  return (
    <div className="lab-journal">
      {entries.map((entry) => (
        <details key={entry.id} className="lab-detail">
          <summary>
            <span>
              <small>{entry.kind}</small> {entry.title}
            </span>
            <time>{kampala(entry.createdAt)}</time>
          </summary>
          <p className="lab-prose">{entry.body}</p>
          {entry.evidence && (
            <p className="lab-prose">
              <strong>Supporting evidence</strong>
              <br />
              {entry.evidence}
            </p>
          )}
          <div className="lab-link-row">
            {entry.documentId && (
              <Link href={`${labPath}/documents/${entry.documentId}`}>
                Document
              </Link>
            )}
            {entry.experimentId && (
              <Link href={`${labPath}/experiments/${entry.experimentId}`}>
                Experiment
              </Link>
            )}
            {entry.configurationId && (
              <Link href={`${labPath}/configuration/${entry.configurationId}`}>
                Configuration
              </Link>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
