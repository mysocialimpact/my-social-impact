import { assessmentTierNames, type AssessmentTier } from "./assessment-pricing";
import { SUPPORT_PRODUCT } from "./contribution-rules";
import type { Framework } from "./rubric";

type Income =
  | { stream: "report_sale"; tier: AssessmentTier; framework: Framework }
  | { stream: "voluntary_support" };

export function labelMsiPayment(params: URLSearchParams, income: Income) {
  const metadata: Record<string, string> = {
    business_line: "MSI",
    product: SUPPORT_PRODUCT,
    income_stream: income.stream,
  };
  let label = "Voluntary support";
  if (income.stream === "report_sale") {
    metadata.assessment_tier = income.tier;
    metadata.assessment_framework = income.framework;
    label = assessmentTierNames[income.tier];
  }
  for (const [key, value] of Object.entries(metadata)) {
    params.set(`metadata[${key}]`, value);
    params.set(`payment_intent_data[metadata][${key}]`, value);
  }
  params.set(
    "payment_intent_data[description]",
    `MSI · My Impact Director · ${label}`,
  );
}
