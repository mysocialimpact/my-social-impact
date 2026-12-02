/** Only supply a channel after verification at a dedicated server entry point. */
export type ReportEntryChannel = "my-impact-director" | "sorp2026";

/** Leave legacy browser handoffs unattributed until the SORP cutover is verified. */
export function standaloneIntakeChannel(): ReportEntryChannel | null {
  return process.env.MID_SORP_LEGACY_HANDOFF_RETIRED === "true"
    ? "my-impact-director"
    : null;
}

export function reportEntryLabel(value: unknown) {
  return value === "sorp2026"
    ? "SORP 2026"
    : value === "my-impact-director"
      ? "My Impact Director"
      : "Unattributed";
}
