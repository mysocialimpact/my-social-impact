import type { PillarKey } from "@/sie/lib/models";

export function PillarIcon({ pillar, size = "regular" }: { pillar: PillarKey; size?: "small" | "regular" | "large" }) {
  return <img aria-hidden="true" alt="" src={`/brand/pillars/${pillar}.png`} className={`pillar-icon pillar-${size}`} />;
}
