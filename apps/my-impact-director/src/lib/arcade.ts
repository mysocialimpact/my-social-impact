import releases from "./arcade-releases.json";

export const slots = ["A", "B", "C", "D", "E"] as const;
export type Slot = (typeof slots)[number];
export const criteria = ["Fun", "Design", "Creativity", "Meaning"] as const;
export type Scores = Record<(typeof criteria)[number], number>;
export type Release = {
  slot: Slot;
  sha256: string;
  url: string;
  title?: string;
  ballot?: "browser";
  instructions?: {
    goal: string;
    start: string;
    mouse?: string;
    keyboard: string;
    touch: string;
  };
};
// Listed in publication order. Entries contain only blind, immutable release details.
export const catalogue = releases as Release[];
export function currentGame(slot: Slot) {
  return catalogue.findLast((entry) => entry.slot === slot);
}
