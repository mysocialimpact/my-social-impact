export const visitEvents = ["landed", "selected", "started"] as const;
export const resultEvents = [
  "opened",
  "pillar",
  "benchmark",
  "compare",
  "email",
  "linkedin",
  "copied",
  "consultation",
  "findings",
] as const;
export type ResultEvent = (typeof resultEvents)[number];
