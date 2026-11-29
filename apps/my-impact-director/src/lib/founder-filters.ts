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
