import { paidReasoning } from "./paid-model";
import type { Framework } from "./rubric";

export const designIntelligence = {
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
