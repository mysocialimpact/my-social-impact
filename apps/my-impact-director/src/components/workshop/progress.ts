export type ProjectRecord = {
  id: string;
  kind: "paid" | "intro";
  slot: string;
  status: string;
  total: number;
  deposit: number;
  balance: number;
  balancePaid: boolean;
  completedAt: string | null;
  meetUrl: string | null;
  brief: string | null;
};
export function projectStage(p: ProjectRecord) {
  switch (p.status) {
    case "confirmed":
      if (p.balancePaid) return "Balance paid";
      if (p.completedAt) return "Project complete";
      if (!p.meetUrl) return "Checking meeting details";
      return p.kind === "intro" ? "Introduction booked" : "Kickoff booked";
    case "paid_pending_calendar":
      return "Deposit paid · confirming meeting";
    case "held":
      return "Check payment or resume checkout";
    case "expired":
      return "Reservation expired";
    case "refunded":
      return "Deposit refunded";
    case "cancelled":
      return "Reservation cancelled";
    default:
      return "Checking reservation";
  }
}
export const bookingPath = (id: string) =>
  "/bespoke-solutions?project_session=" +
  encodeURIComponent(id) +
  "#project-booking";
export function recommendation(org: string, interest: string) {
  if (interest === "audiences") return ["BigUp Africa beta", "bigup"];
  if (interest === "people") return ["Happy Five", "shed-happy"];
  if (interest === "relationships") return ["Rellio", "shed-rellio"];
  if (interest === "finance") return ["MooBooks", "shed-moo"];
  if (/charity|ngo|foundation|trust/i.test(org))
    return ["SORP 2026", "shed-sorp2"];
  if (/creativ|arts|festival|music/i.test(org))
    return ["London Community Arts CIC", "shed-arts"];
  if (/startup|enterprise|corp/i.test(org)) return ["Rellio", "shed-rellio"];
  return ["BigUp Africa beta", "bigup"];
}
