import { founding50Offer } from "./founding-50-copy";
import { regions, type Region } from "./challenge-regions";
import { rubrics, VERSION } from "./rubric";
export const groups = {
  bcorp: "B Corp",
  enterprise: "Social enterprise",
  charity: "NGO or charity",
} as const;
export const audiences = {
  bcorp: "B Corps",
  enterprise: "Social enterprises",
  charity: "NGOs & charities",
} as const;
export const benchmarkNames = {
  bcorp: "B Corp",
  enterprise: "social enterprise",
  charity: "NGO and charity",
} as const;
export type Group = keyof typeof groups;
export function groupOf(value: unknown): Group {
  return value === "charity" || value === "enterprise" ? value : "bcorp";
}
export const challengePath = regions.uk.path;
export const challengeVersion = VERSION + "-snapshot-v1-excellence";
export const challengeUrl = "https://www.myimpactdirector.com" + challengePath;
export const campaignName = regions.uk.name;
export const batchSize = 5;
export const pillars = rubrics.excellence.map((p) => p[0]);
export const offer = founding50Offer;
export const invitation = `An early Christmas gift for your team. I’m inviting ten UK B Corps to help launch The Great British Impact Challenge.

Five minutes. Everyone wins.

Upload your impact report for a free Social Impact Excellence Snapshot. It’s a private digital review you can explore online. You’ll see where your reporting is strongest and what to improve for 2027. If you opt in, your anonymised results will help build a UK benchmark for B Corps, social enterprises, NGOs and charities.

Join here
${challengeUrl}

An optional upgrade gives you three digital reports covering claims, social impact and design. ${offer}

Happy Christmas,
Marcus Warry ACA
My Impact Director

An independent initiative, without B Lab endorsement.
Reply “no further emails” to opt out.`;
export const africaInvitation = `We’re inviting organisations across Africa to join The Great African Impact Challenge. In five minutes you can submit your report for a free, private digital review and see your first results before sign-in. With your consent, verified scores contribute to anonymous national and regional benchmarks.

https://www.myimpactdirector.com${regions.africa.path}

I’d welcome a conversation about making impact expertise more accessible through local partnerships.

Marcus Warry ACA
My Impact Director
Reply “no further emails” to opt out.`;
export type Sample = {
  sample: number;
  averages: number[] | null;
  date: string | null;
};
export type Benchmark = Sample & {
  completed: number;
  types: Record<Group, number>;
  asOf: string;
  eligible: number;
  version: string;
  count: number;
  remaining: number | null;
};
export type Membership =
  | {
      pending: true;
      contribute?: boolean;
      region: Region;
      types: Group[];
      festive: boolean;
    }
  | {
      pending?: false;
      region: Region;
      country: string;
      types: Group[];
      contribute: boolean;
      version: string;
      comparisons: (Sample & { label: string })[];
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
