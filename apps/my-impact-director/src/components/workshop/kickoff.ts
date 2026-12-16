import type { PinkyState } from "./pinky-types";

export type Sharing = "private" | "summary" | "full";

// A preview for the visitor. The authenticated Shed session remains the source
// of the full brief and the conversation, including skipped questions.
export function kickoffSummary(chat: PinkyState | null) {
  const brief = chat?.assessment;
  const text = brief
    ? [brief.idea, ...brief.deliverables.map((item) => "• " + item)].join("\n")
    : (chat?.exchanges[0]?.user ?? "");
  return text.length > 1000 ? text.slice(0, 997).trimEnd() + "…" : text;
}

export function bookingContext(
  chat: PinkyState | null,
  sharing: Sharing,
  summary: string,
  note: string,
) {
  const full = sharing === "full" && !!chat?.assessment;
  // Only share the visitor's own note by default. Don't repeat the original
  // summary when the full server-held brief already contains it.
  const useSummary =
    !!chat?.exchanges.length &&
    (sharing === "summary" || (full && summary !== kickoffSummary(chat)));
  return {
    includePinky: full,
    note:
      [useSummary ? summary.trim() : "", note.trim()]
        .filter(Boolean)
        .join("\n\n") || undefined,
  };
}

type BookingDraft = {
  name?: string;
  email?: string;
  organisation?: string;
  note?: string;
  kind?: "paid" | "intro";
  reference?: string;
  requestKey?: string;
  returnSlot?: string;
  expires?: number;
};

// A detour to Pinky is a draft in this tab. The calendar is still authoritative
// and a reservation in progress must always be recoverable via its reference.
export function savedBooking(storageKey: string): BookingDraft | null {
  try {
    const draft: BookingDraft | null = JSON.parse(
      sessionStorage.getItem(storageKey) || "null",
    );
    if (
      draft?.returnSlot &&
      !draft.reference &&
      !(draft.expires && draft.expires > Date.now())
    ) {
      sessionStorage.removeItem(storageKey);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}
