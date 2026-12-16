// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
export type PinkyInputMode = "text" | "voice";
export type PinkyCategory = "website" | "software" | "app" | "mixed";
export type PinkyAssessment = {
  title?: string; // Older saved briefs have no project title.
  category: PinkyCategory;
  idea: string;
  deliverables: string[];
  expectedOutcome: string;
  longer: string[];
  needs: string[];
  questions?: string[]; // Earlier saved assessments predate this section.
  examples: { label: string; href: string }[];
  workingTogether: string;
  cost: string;
};
export type PinkyExchange = {
  user: string;
  assistant: string;
  inputMode: PinkyInputMode;
  clarification?: boolean;
  skippedQuestion?: string;
};
export type PinkyState = {
  exchanges: PinkyExchange[];
  assessment: PinkyAssessment | null;
  remaining: number;
  dictationRemainingMs?: number;
};
export const PINKY_MESSAGE_LIMIT = 32000;
export const PINKY_TURN_LIMIT = 4;

export const PINKY_SKIP_REPLY =
  "Skip this question and leave it open for the team.";
