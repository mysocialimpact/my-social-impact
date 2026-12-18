export function paidReasoning(
  model: string,
  tier: "advanced" | "ultimate" | "human",
): "medium" | "high" {
  return tier === "advanced" || model.replace(/^openai\//, "") === "gpt-6.1-sol"
    ? "medium"
    : "high";
}
