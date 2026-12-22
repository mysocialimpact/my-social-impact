export const relationshipStatuses = [
  "New",
  "To contact",
  "Contacted",
  "Awaiting response",
  "In conversation",
  "Converted",
  "No further action",
] as const;
export const sourceLabels = {
  customer: "All external customers",
  organic: "Confirmed organic",
  self: "Self-service · discovery unconfirmed",
  existing: "Existing contact or customer",
  outreach: "Founder outreach",
  test: "Internal test or demo",
  unknown: "Unclassified",
  all: "All activity",
} as const;
export const opportunityLabels = {
  attention: "Needs attention",
  all: "All records",
  new: "New registrations · last 7 days",
  complete: "Completed assessments",
  due: "Follow-up due",
  perspective: "Explored another perspective",
  offer: "Viewed upgrade options",
  advanced: "Considered Advanced · unpaid",
  ultimate: "Considered Ultimate · unpaid",
  checkout: "Started checkout · unpaid",
  paid: "Paid reviews",
  human: "Specialist enquiries",
  feedback: "Submitted feedback",
  positive: "Positive feedback",
  dispute: "Disputed a finding",
  suggestion: "Suggestions",
  barrier: "Upgrade barriers",
  issue: "Technical or usability feedback",
} as const;
export function engagementTime(value: unknown) {
  return value
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Africa/Kampala",
      }).format(new Date(String(value)))
    : "Not recorded";
}
