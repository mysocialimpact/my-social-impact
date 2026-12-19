import { paidReasoning } from "./paid-model";
import type { Framework } from "./rubric";

export const originalDesignIntelligence = {
  protocol: "design-visual-first-1.0.0",
  transport: "OpenAI Chat Completions streaming",
  render:
    "Full physical PDF pages at 1,600px, JPEG quality 85. Private durable page renders and resumable surveys.",
  survey: {
    model: "openai/gpt-6.1-terra",
    reasoningEffort: "high",
    maxOutputTokens: 12000,
  },
  director: {
    model: "openai/gpt-6.1-terra",
    reasoningEffort: "high",
    maxOutputTokens: 12000,
  },
  scoring: {
    model: "openai/gpt-6.1-sol",
    reasoningEffort: "medium",
    maxOutputTokens: 18000,
  },
  audit: {
    model: "openai/gpt-6.1-terra",
    reasoningEffort: "high",
    maxOutputTokens: 12000,
  },
} as const;

export const designIntelligence = {
  ...originalDesignIntelligence,
  protocol: "design-visual-first-1.1.0",
  render:
    "Durable 1,600px JPEG85 pages; ordered low-resolution contact sheets for visual sequence; all readable original pages for Sol; disagreement-targeted audit with crops from 2,400px originals.",
  auditPolicy:
    "Re-examine relevant pages, resolve every detected contradiction, and validate complete criterion replacements in either direction before calculating the total.",
} as const;

export function paidIntelligence(
  framework: Framework,
  tier: "advanced" | "ultimate" | "human",
  model: string,
  compact: boolean,
  visualFirst: boolean,
) {
  if (visualFirst) return designIntelligence;
  return {
    protocol: compact
      ? framework === "claims"
        ? "paid-claims-evidence-1.1.0"
        : "paid-evidence-compact-1.0.0"
      : "paid-evidence-batched-1.0.0",
    framework,
    tier,
    scoring: { model, reasoningEffort: paidReasoning(model, tier) },
    transport: compact
      ? "OpenAI Chat Completions streaming"
      : "OpenAI Chat Completions",
  };
}

export function snapshotIntelligence(model: string) {
  return {
    protocol: "free-snapshot-1.0.0",
    transport: "OpenAI Chat Completions",
    scoring: { model, reasoningEffort: "low", maxOutputTokens: 5500 },
    ocr: {
      model,
      reasoningEffort: "low",
      maxOutputTokens: 6500,
      maximumPages: 5,
    },
  };
}
