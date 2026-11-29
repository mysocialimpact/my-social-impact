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
export const definitionVersion = 1;
export const definitions = {
  organisations: [
    "Confirmed independent organisations",
    "Distinct evidenced organisation references linked to screened, verified customer accounts.",
    "Customer directory and verified organisation memberships",
    "Multiple accounts or categories count once. An organisation without a verified reference is excluded.",
  ],
  reports: [
    "Confirmed customer reports",
    "Distinct retained files per canonical customer account with customer provenance and a verified independent submitter and owner in the same canonical account.",
    "Report intake, canonical identities and verified memberships",
    "Historical uploads without confirmed origin are excluded. Expired or deleted files leave this count.",
  ],
  assessments: [
    "Completed customer assessments",
    "Completed framework assessments with a stored score record on eligible reports, initiated by the same verified customer account.",
    "Assessment results and report intake",
    "Document preparation, failed jobs and historical bundled assessments are excluded. Completion measures activity only.",
  ],
  claims: [
    "Claims Code assessments",
    "Completed customer assessments using the Social Impact Claims Code.",
    "Assessment framework and verified completion records",
    "Counts assessments across versions. Scores are never pooled across versions.",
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
    ? "Awaiting verification"
    : value.toLocaleString("en-GB");
}
