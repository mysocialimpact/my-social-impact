export type PillarKey = "purpose" | "leadership" | "data" | "delivery" | "communication";

export type OrganisationType = "individual" | "organisation" | "adviser";
export type AccountType = OrganisationType | "founder";

export type AccountContext = {
  id: string;
  type: AccountType;
  label: string;
  organisationId: string | null;
  organisationSlug: string | null;
  memberRole: string;
};

export type OrganisationJourneyState = {
  organisationId: string;
  organisationName: string;
  organisationType: OrganisationType;
  completedResponses: number;
  expectedResponses: number;
  completionPercent: number;
  outstandingParticipants: Array<{
    name: string;
    kind: "registered-member" | "expected-participant";
  }>;
  activePillars: PillarKey[];
};

export type Question = {
  id: number;
  pillar: PillarKey;
  statement: string;
  meaning: string;
};

export type PillarScore = {
  pillar: PillarKey;
  score: number;
};

export type ScoredAssessment = {
  overall: number;
  maturity: string;
  pillarScores: PillarScore[];
  strengths: Question[];
  opportunities: Question[];
};

export type OrganisationSummary = {
  id: string;
  slug: string;
  name: string;
  organisationType: OrganisationType;
  country: string;
  city: string;
  bcorpStatus: string;
  contactName: string;
  contactEmail: string;
  assessmentCount: number;
  latestAssessmentId: string;
  latestDate: string;
  overall: number;
  maturity: string;
  dataStatus: "active" | "demo" | "quarantined";
  stage: string;
  dateJoined: string;
  lastActivity: string;
  activePillars: PillarKey[];
  purposeStatus: string;
  purposeProgress: number;
};

export type ReportDetail = {
  id: string;
  title: string;
  organisationName: string;
  contactName: string;
  generatedAt: string;
  source: string;
  overall: number;
  maturity: string;
  pillarScores: PillarScore[];
  strengths: Question[];
  opportunities: Question[];
  commentary: string;
  recommendation: string;
};
