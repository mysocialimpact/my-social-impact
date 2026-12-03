import { bundlePriceTerms } from "./commercial-policy";
import { assessmentStripeConfig } from "./assessment-stripe";

// Public information pages stay readable if a live quote cannot be loaded.
// Payment always obtains and validates its own current quote server-side.
export async function publicPricing() {
  try {
    const terms = await bundlePriceTerms();
    const checkout = assessmentStripeConfig();
    return {
      suggested: terms.suggested,
      available: {
        advanced: Boolean(checkout) && terms.available.advanced,
        ultimate: Boolean(checkout) && terms.available.ultimate,
        human: Boolean(checkout?.bridge) && terms.available.human,
      },
    };
  } catch {
    return null;
  }
}
