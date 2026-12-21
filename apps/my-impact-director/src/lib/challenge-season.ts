// Set GBIC_FESTIVE=off for an early changeover across the site.
export const christmasEnds = Date.parse("2027-01-06T00:00:00Z");
export function festiveChallenge(now = Date.now()) {
  return process.env.GBIC_FESTIVE !== "off" && now < christmasEnds;
}
