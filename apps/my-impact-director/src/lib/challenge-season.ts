// Server only. Keep the landing page and every private review on the same calendar.
export function festiveChallenge(now = Date.now()) {
  return (
    process.env.GBIC_FESTIVE !== "off" &&
    now < Date.parse("2027-01-06T00:00:00Z")
  );
}
