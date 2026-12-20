import { founding50Offer } from "./founding-50-copy";
import { rubrics } from "./rubric";
export const groups = {
  bcorp: "UK B Corp",
  enterprise: "Social enterprise",
  charity: "NGO or charity",
} as const;
export const audiences = {
  bcorp: "B Corps",
  enterprise: "Social enterprises",
  charity: "NGOs & charities",
} as const;
export const benchmarkNames = {
  bcorp: "UK B Corp",
  enterprise: "social enterprise",
  charity: "NGO and charity",
} as const;
export type Group = keyof typeof groups;
export function groupOf(value: unknown): Group {
  return value === "charity" || value === "enterprise" ? value : "bcorp";
}
export const challengePath = "/great-british-impact-challenge";
export const challengeUrl = "https://www.myimpactdirector.com" + challengePath;
export const campaignName = "The Great British Impact Challenge";
export const batchSize = 5;
export const pillars = rubrics.excellence.map((p) => p[0]);
export const offer = founding50Offer;
export const invitation = `Five minutes. Everyone wins.

B Corps, social enterprises, NGOs and charities can all join The Great British Impact Challenge for a free Social Impact Excellence Snapshot of their impact report. See where you could improve and how you compare with your peers as your group’s benchmark grows.

Upgrade to Ultimate AI for three assessments of one report. ${offer}

${challengeUrl}

An independent My Impact Director initiative, without B Lab endorsement.

Marcus Warry ACA
My Impact Director
Reply “no further emails” to opt out.`;
export type Benchmark = {
  count: number;
  remaining: number | null;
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
