import {
  REPORT_VERSION,
  REPORT_SCORING,
  isReportV2,
  isRevisedReport,
  reportCriteriaFor,
  reportV2Anchors,
  reportWeightsFor,
} from "./report-methodology";
import { reportV2Anchors as originalDesignAnchors } from "./report-methodology-2-0-0";
import {
  ANCHORS,
  COVERAGE,
  criteria,
  frameworkNames,
  LIMITATION,
  reportAnchors,
  VERSION,
  type Framework,
} from "./rubric";

export function activeMethodology(framework: Framework) {
  return framework === "report" ? REPORT_VERSION : VERSION;
}

export function methodologyVersion(framework: Framework, saved: string | null) {
  if (
    saved === VERSION ||
    saved === `${VERSION}-${framework}` ||
    (framework !== "report" && saved === `${VERSION}-snapshot-v1-${framework}`)
  )
    return VERSION;
  const design = saved?.match(/^(2\.[0-9]+\.[0-9]+)(?:-report)?$/)?.[1];
  return framework === "report" && design ? design : null;
}

export const methodologyPath = "/founder/methodologies";
export const methodologyHref = (framework: Framework, version: string) =>
  `${methodologyPath}/${framework}/${version}`;

const titles = {
  excellence:
    "Assess what the report demonstrates about the organisation’s purpose, leadership, data, delivery and communication.",
  claims:
    "Assess whether material impact claims are supported, proportionate, transparent, balanced and accompanied by learning.",
  report:
    "Assess how the designed publication communicates its impact to an intended reader.",
};

const textEvidence =
  "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.";
const textInstruction =
  "Apply the criterion to the supplied catalogue and score using the anchored execution. Explain what the evidence establishes, the limits of the evidence and what would justify a higher score. An unsupported or unreadable criterion is excluded with its reason. Record why a claim is credible or qualified. Use a specific recommendation for each principle.";
const designInstruction =
  "Use actual observed physical pages and criterion-specific execution anchors. Describe what typography, composition, sequence, storytelling or data displays accomplish for the reader. Preserve the distinction between absence of supporting evidence and genuinely ineffective execution. Do not infer technical accessibility, organisational impact or unseen material. Count each issue in its relevant category.";
const designLimits =
  "An indicative creative assessment. Judgement depends on the publication, audience and material examined. The review does not establish technical PDF accessibility or verify the impact claimed in the report.";
const equalWeights = [20, 20, 20, 20, 20];
const revisions = {
  "1.0.0": {
    previous: null,
    source:
      "Original v1 catalogue retained in the engine. Git source introduced 15–16 November 2026. Live activation and approval dates are unverified.",
    change: "First recoverable version.",
    reason: "The original release rationale was not recorded.",
  },
  "2.0.0": {
    previous: "1.0.0",
    source:
      "Versioned visual rubric committed 16 November 2026. Live publication and activation dates are unverified.",
    change:
      "Introduced Readability and hierarchy, Storytelling, Visual design, Data communication and Accessibility with criteria-specific anchors.",
    reason:
      "Separate execution judgements from checklist-style evidence and support them with physical pages.",
  },
  "2.0.1": {
    previous: "2.0.0",
    source:
      "Revised methodology documented in the November 2026 calibration archive. Live publication and activation dates are unverified.",
    change:
      "Reorganised the five design categories, moved readability and hierarchy apart and revised weights and anchors.",
    reason:
      "Give practical reader effort and information structure explicit roles and avoid double counting.",
  },
  "2.1.0": {
    previous: "2.0.1",
    source:
      "17 November 2026 art-direction release record and saved live runs. Exact activation time is unverified.",
    change:
      "Retained the five revised categories and weights. The recorded release added independent editorial consistency and numeric publication checks.",
    reason:
      "Make scores conditional on defensible evidence and editorial consistency.",
  },
  "2.2.0": {
    previous: "2.1.0",
    source: "Founder release brief, 19 December 2026.",
    change:
      "Visual Design increases from 25% to 30%. Information Hierarchy drops from 30% to 17.5%, Readability & Copy from 25% to 17.5%, Storytelling rises from 10% to 17.5% and Data Presentation from 10% to 17.5%. The 25 criteria and anchors are retained.",
    reason:
      "Give visual execution the largest weight while retaining four equally weighted editorial and communication dimensions.",
  },
} as const;

export function methodologyDefinition(
  framework: Framework,
  version: keyof typeof revisions,
) {
  const design = framework === "report";
  const anchoredDesign = design && isReportV2(version);
  const revised = design && isRevisedReport(version);
  const criteriaRows = anchoredDesign
    ? reportCriteriaFor(version).map((row) => ({
        ...row,
        evidence:
          "evidence" in row
            ? row.evidence
            : "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader.",
      }))
    : criteria(framework, version).map((row) => ({
        ...row,
        title: row.question,
        evidence: design
          ? "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected."
          : textEvidence,
        anchors: design ? reportAnchors : ANCHORS,
      }));
  const categories = [...new Set(criteriaRows.map((row) => row.principle))].map(
    (name, index) => ({
      name,
      weight: anchoredDesign
        ? reportWeightsFor(version)[index]
        : equalWeights[index],
      criteria: criteriaRows.filter((row) => row.principle === name),
    }),
  );
  const coverage = anchoredDesign
    ? { minimumPerPrinciple: 4, minimumTotal: 22 }
    : design
      ? { minimumPerPrinciple: 4, minimumTotal: 22 }
      : COVERAGE;
  return {
    framework,
    version,
    title: frameworkNames[framework],
    purpose: titles[framework],
    categories,
    count: criteriaRows.length,
    coverage,
    anchors: anchoredDesign
      ? revised
        ? reportV2Anchors
        : originalDesignAnchors
      : design
        ? reportAnchors
        : ANCHORS,
    scoring: anchoredDesign
      ? REPORT_SCORING
      : `Apply the 0–4 anchors. Each principle contributes its mean score divided by four times 20 points. A total requires ${coverage.minimumTotal} assessable criteria and at least ${coverage.minimumPerPrinciple} in each principle.`,
    missing:
      "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
    instructions: design ? designInstruction : textInstruction,
    limits: design ? designLimits : LIMITATION,
    record: revisions[version],
    publication: version === REPORT_VERSION ? "2026-12-19" : null,
    approval:
      version === REPORT_VERSION
        ? "Founder approved in the release brief"
        : "Historical approval record unverified",
  };
}

export type MethodologyDefinition = ReturnType<typeof methodologyDefinition>;
export const recoverableMethodologies = [
  methodologyDefinition("excellence", "1.0.0"),
  methodologyDefinition("claims", "1.0.0"),
  ...(["1.0.0", "2.0.0", "2.0.1", "2.1.0", "2.2.0"] as const).map((v) =>
    methodologyDefinition("report", v),
  ),
];
