export const pwcPath = "/founder/pwc-impact-reporting";
export const publicPwcPath = "/pwc-impact-reporting";
export const pwcAwards2026 =
  "https://www.pwc.co.uk/who-we-are/pwc-building-trust-awards.html";
export const pwcAwards2025 =
  "https://www.linkedin.com/posts/pwc-uk_congratulations-to-all-the-winners-from-our-activity-7392525466831781888-A8zr";
export const pwcSocialEnterprise =
  "https://www.pwc.co.uk/who-we-are/our-purpose/community-engagement/social-enterprise/impact-and-reporting.html";
export type CohortEntry = {
  key: string;
  year: 2025 | 2026;
  category: "Social enterprise" | "Charity";
  name: string;
  winner: boolean;
  source: string;
  title: string;
  pdf?: string;
  alternatePdf?: string;
  reportLink?: string;
  evidence?: string;
  edition: "confirmed" | "candidate" | "unlocated" | "web";
};
export const pwcCohort: readonly CohortEntry[] = [
  {
    key: "migrateful",
    year: 2026,
    category: "Social enterprise",
    name: "Migrateful",
    winner: true,
    source: "https://www.migrateful.org/our-impact/",
    title: "Impact Report 2024/25",
    pdf: "https://www.migrateful.org/wp-content/uploads/2026/04/Migrateful-Impact-Report-2425.pdf",
    edition: "candidate",
  },
  {
    key: "breathe",
    year: 2026,
    category: "Social enterprise",
    name: "Breathe Arts Health Research",
    winner: false,
    source: "https://breatheahr.org/about-us/",
    title: "Our Impact · programme outcomes",
    reportLink: "https://breatheahr.org/about-us/our-impact/",
    edition: "web",
  },
  {
    key: "tutors",
    year: 2026,
    category: "Social enterprise",
    name: "Tutors United",
    winner: false,
    source: "https://www.tutorsunited.org/news/impact-report-2024-25",
    title: "Impact Report 2024–25",
    pdf: "https://www.tutorsunited.org/s/Tutors-United-Impact-Report-2024-25.pdf",
    edition: "candidate",
  },
  {
    key: "wwf",
    year: 2026,
    category: "Charity",
    name: "WWF-UK",
    winner: true,
    source:
      "https://www.wwf.org.uk/our-reports/wwf-uk-annual-report-financial-statements-2024-25",
    title: "Annual Report and Financial Statements 2024–25",
    pdf: "https://www.wwf.org.uk/sites/default/files/2026-01/WWF-UK%20Annual%20Report%20and%20Financial%20Statements%202024-25.pdf",
    edition: "candidate",
  },
  {
    key: "national-trust",
    year: 2026,
    category: "Charity",
    name: "National Trust",
    winner: false,
    source:
      "https://docs.nationaltrust.org.uk/national-trust-annual-report-2024-25",
    title: "Annual Report 2024–25",
    pdf: "https://nt.global.ssl.fastly.net/binaries/content/assets/website/national/pdf/annual-report-2024-25.pdf",
    // Same annual report on the Charity Commission's public register.
    alternatePdf:
      "https://register-of-charities.charitycommission.gov.uk/en/charity-search?_uk_gov_ccew_onereg_charitydetails_web_portlet_CharityDetailsPortlet_objectiveId=A17998999&_uk_gov_ccew_onereg_charitydetails_web_portlet_CharityDetailsPortlet_priv_r_p_mvcRenderCommandName=%2Faccounts-and-annual-returns&_uk_gov_ccew_onereg_charitydetails_web_portlet_CharityDetailsPortlet_priv_r_p_organisationNumber=205846&p_p_cacheability=cacheLevelPage&p_p_id=uk_gov_ccew_onereg_charitydetails_web_portlet_CharityDetailsPortlet&p_p_lifecycle=2&p_p_mode=view&p_p_resource_id=%2Faccounts-resource&p_p_state=maximized",
    edition: "candidate",
  },
  {
    key: "royal-parks",
    year: 2026,
    category: "Charity",
    name: "The Royal Parks",
    winner: false,
    source:
      "https://www.royalparks.org.uk/park-management/publications-policies",
    title: "Annual Report 2024–25",
    pdf: "https://www.royalparks.org.uk/sites/default/files/2026-01/Annual%20Report%202024-25.pdf",
    edition: "candidate",
  },
  {
    key: "breadwinners",
    year: 2025,
    category: "Social enterprise",
    name: "Breadwinners",
    winner: true,
    source:
      "https://www.breadwinners.org.uk/blog/2025/7/22/participatory-action-research-environmental-impact-20242025",
    title:
      "Participatory Action Research and Environmental Impact Report 2024/25",
    reportLink:
      "https://drive.google.com/file/d/1zCZZiBxWn1sDeSOLQqjoKC_wRyUOg1eb/view?usp=drive_link",
    evidence:
      "https://www.breadwinners.org.uk/blog/2025/11/10/breadwinners-announced-winner-of-the-impact-in-social-enterprise-202-award-at-the-pwc-building-trust-awards",
    edition: "candidate",
  },
  {
    key: "leaders-plus",
    year: 2025,
    category: "Social enterprise",
    name: "Leaders Plus CIC",
    winner: false,
    source: "https://www.leadersplus.org/our-impact/",
    title:
      "Organisational Impact Report: Beyond the Individual · May 2024 cohort",
    reportLink:
      "https://144976199.fs1.hubspotusercontent-eu1.net/hubfs/144976199/Organisational%20Impact%20Report%202025.pdf",
    edition: "candidate",
  },
  {
    key: "nimbus",
    year: 2025,
    category: "Social enterprise",
    name: "Nimbus Disability",
    winner: false,
    source:
      "https://www.nimbusdisability.com/news/2025-11-06-nimbus-disability-highly-commended-in-prestigious-pwc-building-trust-awards-for-social-impact/",
    title: "Access Card at Bristol Old Vic · impact case study",
    reportLink:
      "https://www.nimbusdisability.com/case-studies/bristol-old-vic/",
    edition: "web",
  },
  {
    key: "royal-society",
    year: 2025,
    category: "Charity",
    name: "The Royal Society",
    winner: true,
    source:
      "https://www.royalsociety.org/about-us/how-we-are-governed/trustees-report-and-financial-statements/archive-statements/",
    title: "Trustees’ Report and Financial Statements 2024–25",
    pdf: "https://royalsociety.org/-/media/about-us/governance/trustees-report-financial-statements-2024-2025.pdf",
    edition: "confirmed",
    evidence:
      "https://www.royalsociety.org/-/media/about-us/governance/trustees-report-financial-statements-2025-2026.pdf",
  },
  {
    key: "macmillan",
    year: 2025,
    category: "Charity",
    name: "Macmillan Cancer Support",
    winner: false,
    source: "https://www.macmillan.org.uk/about-us/organisation/annual-reports",
    title: "Annual Report and Accounts 2024",
    pdf: "https://www.macmillan.org.uk/dfsmedia/1a6f23537f7f4519bb0cf14c45b2a629/22819-10061/Macmillan%20Annual%20Report%202024",
    edition: "candidate",
  },
  {
    key: "nuffield",
    year: 2025,
    category: "Charity",
    name: "Nuffield Health",
    winner: false,
    source:
      "https://www.nuffieldhealth.com/about-us/how-we-are-governed/previous-annual-reports",
    title: "Annual Report and Financial Statements 2024",
    pdf: "https://www.nuffieldhealth.com/downloads/nuffield-health-annual-report-2024",
    edition: "candidate",
  },
];
export const pwcContacts = [
  {
    name: "Daniel Chan MBE",
    role: "Charities Leader and partner sponsor, Reporting in Charities",
    url: "https://www.pwc.co.uk/contacts/d/daniel-chan.html",
    email: "daniel.y.chan@pwc.com",
    purpose: "Charity reporting and methodology feedback",
  },
  {
    name: "David Adair",
    role: "Head of Community Engagement",
    url: "https://www.pwc.co.uk/who-we-are/our-purpose/community-engagement.html",
    email: "david.r.adair@pwc.com",
    purpose: "Social enterprise award and introductions to the programme team",
  },
  {
    name: "Alan McGill",
    role: "Partner, sustainability assurance and non-financial reporting; awards contact",
    url: "https://www.pwc.co.uk/contacts/a/alan-d-mcgill.html",
    email: "alan.d.mcgill@pwc.com",
    purpose: "Cross-category benchmarking and reporting innovation",
  },
  {
    name: "Monica Chadha",
    role: "Independent chair of the awards judging panel",
    url: pwcAwards2026,
    purpose: "Independent perspective on judging and assessment calibration",
  },
];
export type BenchmarkScore = {
  overall: number | null;
  provisional: boolean;
  coverage: number;
  principles: { name: string; score: number | null; maximum: number }[];
};
export type BenchmarkReview = {
  document_id: string;
  document_status: string;
  review_id: string | null;
  title: string;
  reporting_period: string | null;
  source_url: string;
  status: string;
  score: BenchmarkScore | null;
  version: string | null;
  configuration: string | null;
  cost: string | null;
};
export function eligibleScore(
  r: Pick<BenchmarkReview, "status" | "score"> | undefined,
) {
  if (
    !r ||
    r.status !== "complete" ||
    r.score?.provisional ||
    typeof r.score?.overall !== "number" ||
    !Number.isFinite(r.score.overall) ||
    r.score.overall < 0 ||
    r.score.overall > 100
  )
    return null;
  return r.score.overall;
}
export function cohortComparison(rows: (BenchmarkReview | undefined)[]) {
  if (
    rows.length !== 6 ||
    rows.some(
      (r) => eligibleScore(r) === null || !r?.configuration || !r.version,
    )
  )
    return null;
  const config = rows[0]!.configuration,
    version = rows[0]!.version;
  if (rows.some((r) => r?.configuration !== config || r?.version !== version))
    return null;
  return {
    mean: rows.reduce((sum, r) => sum + eligibleScore(r)!, 0) / 6,
    configuration: config,
    version,
  };
}
