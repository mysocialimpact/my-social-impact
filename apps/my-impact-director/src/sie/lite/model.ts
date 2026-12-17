import type { PillarKey } from "../lib/models";
export const version = "sorp-7bdb36d0";
export const consent = "interview-1";
export const labels = [
  "Not Yet Considered",
  "Emerging",
  "Developing",
  "Established",
  "Fully Embedded",
];
export const fields = [
  "Our explanation",
  "Current practice",
  "Examples",
  "Clarifications",
  "Still uncertain",
] as const;
export type Question = {
  id: string;
  section: string;
  question: string;
  why: string;
  prompt: string;
  stars: string[];
};
export type Answer = { score: number | null; text: string };
export type Turn = {
  question: string;
  answer?: string;
  excerpt?: string;
  field: number;
  intent: string;
};
export type Interview = {
  id: string;
  pillar: PillarKey;
  basis: Answer[];
  basis_revision: number;
  revision: number;
  turns: Turn[];
  draft: string;
  summary: string[] | null;
  paused: boolean;
  shared_at: string | null;
  completed_at: string | null;
  started_at: string;
};
export type Work = { answers: Answer[]; revision: number; answered: number };
export type Scope = { org: string; user: string; pillar: PillarKey };
export function complete(a: Answer, i: number) {
  return i < 20
    ? Number.isInteger(a.score) && Number(a.score) >= 1 && Number(a.score) <= 5
    : !!a.text.trim();
}
// Build 55 scorePurpose, scoreLeadership, scoreData, scoreDelivery and scoreCommunications.
export function result(answers: Answer[]) {
  if (answers.length !== 25 || !answers.every(complete)) return null;
  const score =
    Math.round(
      (answers.slice(0, 20).reduce((sum, a) => sum + Number(a.score), 0) / 20) *
        10,
    ) / 10;
  return {
    score,
    maturity:
      labels[[1.8, 2.6, 3.4, 4.2, Infinity].findIndex((n) => score < n)],
  };
}
export function notes(turns: Turn[]) {
  return fields.map((_, i) =>
    turns
      .filter((t) => t.answer && t.field === i)
      .map((t) => t.excerpt || t.answer)
      .join("\n\n"),
  );
}
export const contact = "mailto:marcus@mysocialimpact.org?subject=";
export const review = contact + "Diagnostic%20Lite%20review";
