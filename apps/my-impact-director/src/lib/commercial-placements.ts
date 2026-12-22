export const commercialPlacements = [
  "top",
  "insight",
  "bottom",
  "library",
  "mobile",
  "completion",
  "email",
  "pricing",
  "direct",
] as const;
export type Placement = (typeof commercialPlacements)[number];
export const placementNames: Record<Placement, string> = {
  top: "Report opening",
  insight: "Personalised finding",
  bottom: "Report closing",
  library: "My Reports",
  mobile: "Mobile reading control",
  completion: "Report completion",
  email: "Eligible email",
  pricing: "Public pricing",
  direct: "Direct or unknown",
};
export function placement(value: unknown): Placement {
  return commercialPlacements.find((item) => item === value) || "direct";
}
