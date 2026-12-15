import type { PillarKey } from "./models";
import { PILLARS } from "./questions";

export function pillarLabel(pillar: PillarKey) {
  return PILLARS.find((item) => item.key === pillar)?.label || pillar;
}

export function currentOrganisationStage(overall: number, activePillars: PillarKey[], purposeStatus: string) {
  if (purposeStatus === "complete") return "Purpose complete";
  if (purposeStatus !== "not_started") return "Purpose in progress";
  if (activePillars.includes("purpose")) return "Purpose pillar active";
  if (activePillars.length) return `${pillarLabel(activePillars[0])} pillar active`;
  return overall ? "Maturity Assessment complete" : "Registered";
}
