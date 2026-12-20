import { testFindings } from "./art-director";
export function stream(model: string, result: unknown) {
  return new Response(
    [
      {
        choices: [
          {
            index: 0,
            delta: { content: JSON.stringify(result) },
            finish_reason: "stop",
          },
        ],
      },
      { choices: [], usage: { prompt_tokens: 100, completion_tokens: 50 } },
    ]
      .map(
        (part) =>
          "data: " + JSON.stringify({ model, id: "offline", ...part }) + "\n\n",
      )
      .join("") + "data: [DONE]\n\n",
  );
}

export function designFindings() {
  return testFindings().map(({ evidence: ignoredEvidence, ...f }) => {
    void ignoredEvidence;
    return { ...f, evidenceIds: ["P1.1"] };
  });
}
export function designAudit(
  model: string,
  caseState = { invalid: false, unresolved: false },
) {
  const source = designFindings();
  const answer = {
    finding: "The opening is a synthetic example of an identified outcome.",
    page: 1,
    access: "easy",
  };
  return stream(model, {
    corrections: [
      {
        ...source.find((f) => f.id === "report.3.2"),
        score: 2,
        visualPages: [caseState.invalid ? 40 : 1],
      },
      { ...source.find((f) => f.id === "report.2.1"), score: 4 },
    ],
    resolutions: caseState.unresolved
      ? []
      : [
          {
            pillar: "Visual Design",
            explanation:
              "The typography raised the overall judgement beyond the readable evidence on the opening page.",
            pages: [1],
          },
        ],
    actions: [0, 1, 2].map((i) => ({
      priority: "important",
      title: "Measured action " + i,
      detail: "Provide clearer labels in the synthetic layout " + i,
      criterionIds: [source[i].id],
    })),
    strengths: ["The report helps readers locate evidence in the opening."],
    opportunities: ["Use larger text for qualifications and comparisons."],
    pillarSummaries: [],
    summary:
      "The reader can find the main measure and would benefit from clearer labels.",
    editorial: {
      verdict: "The audited visual evidence supports the revised findings.",
      attention: "The first heading draws attention to the findings.",
      scoreConsistency: "consistent",
      scoreExplanation:
        "The recorded corrections reflect evidence from the directly re-examined pages.",
      readerTest: {
        outcomes: answer,
        scale: answer,
        limitations: answer,
        nextSteps: answer,
      },
    },
  });
}
