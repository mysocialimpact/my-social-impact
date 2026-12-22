import { currentGame, type Slot } from "./arcade";

// Only the display credit for each requested, currently published edition is public.
export function arcadeCredits(
  slots: readonly Slot[],
): Partial<Record<Slot, string>> {
  const credits: Partial<Record<Slot, string>> = {};
  try {
    const byDigest = JSON.parse(process.env.ARCADE_RELEASE_CREDITS || "{}");
    for (const slot of slots) {
      const game = currentGame(slot);
      const credit = game && byDigest?.[game.sha256];
      if (typeof credit === "string" && credit.trim())
        credits[slot] = credit.trim();
    }
  } catch {
    // A missing credit must not prevent the game from opening.
  }
  return credits;
}
