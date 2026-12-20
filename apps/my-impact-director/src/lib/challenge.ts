import { rubrics } from "./rubric";
export const groups = {
  bcorp: "UK B Corp",
  enterprise: "Social enterprise",
  charity: "Charity",
} as const;
export type Group = keyof typeof groups;
export function groupOf(value: unknown): Group {
  return value === "charity" || value === "enterprise" ? value : "bcorp";
}
export const challengePath = "/great-british-impact-challenge";
export const challengeUrl = "https://www.myimpactdirector.com" + challengePath;
export const campaignName = "The Great British Impact Challenge";
export const consultationLimit = 50;
export const batchSize = 5;
export const pillars = rubrics.excellence.map((p) => p[0]);
export const offer =
  "The first 50 UK B Corps to complete a free challenge review each get a complimentary 30-minute consultation with Marcus Warry ACA.";
export const invitation = `Five minutes. Everyone wins.

Join The Great British Impact Challenge for a free Social Impact Excellence review of your impact report. See where you could improve and how you compare as the anonymous UK B Corp benchmark grows.

${offer} No purchase needed.

${challengeUrl}

An independent My Impact Director initiative, without B Lab endorsement.

Marcus Warry ACA
My Impact Director
Reply “no further emails” to opt out.`;
export type Benchmark = {
  count: number;
  remaining: number;
  sample: number;
  averages: number[] | null;
};
export type Membership = {
  group: Group;
  festive: boolean;
  place: number | null;
  duplicate: boolean;
  benchmark: Benchmark;
};
export function percentages(
  s?: {
    overall: number | null;
    provisional: boolean;
    principles: { name: string; score: number | null; maximum: number }[];
  } | null,
) {
  if (!s || s.provisional || s.overall === null) return null;
  const values = [
    s.overall,
    ...pillars.map((name) => {
      const p = s.principles.find((p) => p.name === name);
      return p && p.score !== null && p.maximum > 0
        ? (p.score * 100) / p.maximum
        : NaN;
    }),
  ];
  return values.every((x) => Number.isFinite(x) && x >= 0 && x <= 100)
    ? values
    : null;
}
