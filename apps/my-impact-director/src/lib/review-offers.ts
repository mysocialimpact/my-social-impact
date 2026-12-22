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
  places: 50,
} as const;
