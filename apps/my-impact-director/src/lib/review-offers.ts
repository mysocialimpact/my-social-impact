import { assessmentPrices, assessmentTierNames } from "./assessment-pricing";

const sterling = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export function money(pence: number) {
  return sterling.format(pence / 100);
}

// Published launch terms match the founding promotion seeded by assessment commerce.
export const foundingOffer = {
  code: "FOUNDING50",
  discountPence: 5000,
  places: 20,
} as const;

export const aiOffers = [
  {
    name: "Everyday AI",
    price: "Free",
    detail:
      "Upload one introductory report per free account. Use all three standard frameworks to see what the evidence supports, how you manage impact and how clearly you communicate.",
  },
  {
    name: assessmentTierNames.advanced,
    price: money(assessmentPrices.advanced),
    detail:
      "Revisit one framework with a more capable model. It takes a closer look at the evidence behind important findings and where your report could be stronger.",
  },
  {
    name: assessmentTierNames.ultimate,
    price: money(assessmentPrices.ultimate),
    detail:
      "Our most thorough planned AI assessment of one framework. It examines conflicting evidence and explains where the conclusions still leave room for judgement.",
  },
] as const;
