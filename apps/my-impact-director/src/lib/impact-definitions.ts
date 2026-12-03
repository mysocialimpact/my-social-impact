export const sectors = [
  "Funders & Investors",
  "NGOs & Charities",
  "B Corps",
  "Social Enterprises",
  "Corporates & Brands",
] as const;
export const roadmapStatuses = [
  "Live",
  "In development",
  "Coming next",
  "Exploring",
] as const;
export const consentVersion = 1;
export const definitionVersion = 2;
export const definitions = {
  organisations: [
    "Independent organisations supported",
    "Distinct verified organisations with at least one completed assessment on an eligible report.",
    "Customer directory and verified organisation memberships",
    "Multiple accounts or categories count once. An organisation without a verified reference is excluded.",
  ],
  reports: [
    "Distinct customer reports assessed",
    "Distinct retained files with a completed perspective and verified independent customer attribution. The same file counts once per canonical account.",
    "Report intake, canonical identities and verified memberships",
    "Historical uploads without confirmed origin are excluded. Expired or deleted files leave this count.",
  ],
  assessments: [
    "Completed report perspectives",
    "Distinct combinations of report file, canonical customer account and completed perspective across eligible free and paid work.",
    "Assessment results and report intake",
    "Document preparation, failed jobs and historical bundled assessments are excluded. Completion measures activity only.",
  ],
  claims: [
    "Claims Code assessments",
    "Completed customer assessments using the Social Impact Claims Code.",
    "Assessment framework and verified completion records",
    "Repeat assessments of the same file and perspective count once.",
  ],
  excellence: [
    "Excellence assessments",
    "Completed customer assessments using Social Impact Excellence.",
    "Assessment framework and verified completion records",
    "Report-based assessments only.",
  ],
  design: [
    "Design Review assessments",
    "Completed customer assessments using The Impact Design Review.",
    "Assessment framework and verified completion records",
    "Design assessment completion does not demonstrate improvement.",
  ],
  snapshots: [
    "Reports receiving a free snapshot",
    "Distinct eligible files with a completed one-perspective snapshot.",
    "Verified customer completions on the snapshot service",
    "Earlier Everyday AI reviews used a different free service and are excluded here.",
  ],
  paid: [
    "Reports receiving paid intelligence",
    "Distinct eligible files with an earned, delivered live paid review. A bundle requires three completed perspectives, and a Human bundle also requires recorded human delivery.",
    "Payment, fulfilment and verified report records",
    "A second upgrade on the same file counts once. Historical consultations without a recorded human delivery are excluded.",
  ],
  research: [
    "Assessed reports opted into research",
    "Distinct eligible files with a completed perspective and a current voluntary permission for aggregate research and benchmarking.",
    "Assessment records and the latest applicable permission",
    "Permission is optional. Some participating reports cannot be used in a comparable benchmark.",
  ],
  feedback: [
    "Customer feedback received",
    "Feedback entries linked to verified independent customer accounts.",
    "Feedback inbox and canonical identities",
    "Anonymous and unattributed feedback are excluded. Multiple entries can come from one person.",
  ],
  enquiries: [
    "Human service enquiries",
    "Recorded service enquiries from verified independent customer accounts.",
    "Service enquiry register",
    "Excludes feedback submissions. An enquiry can precede any professional engagement.",
  ],
  engagements: [
    "Confirmed professional engagements",
    "Eligible service enquiries explicitly marked as converted.",
    "Service enquiry register and conversion records",
    "Counts recorded conversions only.",
  ],
  pending: [
    "Reports awaiting attribution",
    "Retained uploads without a qualifying independent customer attribution, after excluding known Founder and test activity.",
    "Report provenance and canonical customer directory",
    "Pending records are excluded from confirmed customer totals. Their historical purpose may never be established.",
  ],
} as const;
export type Metric = keyof typeof definitions;
export const metricIds = Object.keys(definitions) as Metric[];
export type Measurements = Record<Metric, number>;
export function measurementLabel(value: number | undefined) {
  return value === undefined
    ? "Not yet measured"
    : value.toLocaleString("en-GB");
}
