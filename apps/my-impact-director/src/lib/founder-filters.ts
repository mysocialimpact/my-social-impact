export const scopeLabels = {
  customer: "External Customers",
  founder: "Founder Activity",
  uncertain: "Tests & Unclassified",
  all: "All",
} as const;
export type Scope = keyof typeof scopeLabels;
export function readScope(value: string | null): Scope {
  return value && Object.hasOwn(scopeLabels, value)
    ? (value as Scope)
    : "customer";
}

export const costScopeLabels = {
  all: "All work",
  mine: "My work",
  others: "Other people",
  uncertain: "Tests & unattributed",
} as const;
export type CostScope = keyof typeof costScopeLabels;
export function readCostScope(value: string | null): CostScope {
  return value && Object.hasOwn(costScopeLabels, value)
    ? (value as CostScope)
    : "all";
}
