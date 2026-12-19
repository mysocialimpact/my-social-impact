import assert from "node:assert/strict";
import test from "node:test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import {
  analyseBundleStep,
  type BundleJob,
  type BundleStage,
} from "../src/lib/bundle-analysis";
import { designIntelligence } from "../src/lib/assessment-intelligence";
import { REPORT_VERSION } from "../src/lib/report-methodology";
import { firstOpinion, testFindings } from "./fixtures/art-director";

function stream(model: string, result: unknown) {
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

test("production uses the calibration prompts and all 43 scoring images, and validates upward and downward audit corrections", async (t) => {
  const oldKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "offline-fixture";
  t.after(() => {
    if (oldKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = oldKey;
  });
  const pdf = await PDFDocument.create(),
    font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = Array.from({ length: 43 }, (_, index) => ({
    page: index + 1,
    readable: true,
    extraction: "text" as const,
    text: "Synthetic community housing advice report.",
  }));
  for (const page of pages)
    pdf
      .addPage([300, 400])
      .drawText(page.text, { x: 16, y: 340, size: 9, font });
  const bytes = Buffer.from(await pdf.save());
  const roles: string[] = [],
    seen: number[] = [];
  const first = firstOpinion(),
    { observations: ignored, ...opinion } = first;
  void ignored;
  const source = testFindings().map(({ evidence: ignoredEvidence, ...f }) => {
    void ignoredEvidence;
    return { ...f, evidenceIds: ["P1.1"] };
  });
  const caseState = { invalid: false, unresolved: false };
  t.mock.method(global, "fetch", async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const content = body.messages.at(-1).content;
    const data = JSON.parse(content[0].text);
    const caption = content
      .filter((item: { type: string }) => item.type === "text")
      .slice(1)
      .map((item: { text: string }) => item.text);
    const images = content.filter(
      (item: { type: string }) => item.type === "image_url",
    );
    const system = body.messages[0].content;
    assert.equal(body.stream, true);
    if (data.coverage) {
      roles.push("survey");
      assert.equal(body.model, "gpt-6.1-terra");
      assert.equal(body.reasoning_effort, "high");
      assert.match(system, /template repetition/);
      assert.ok(
        caption.some((line: string) => line.includes("ordered overview")),
      );
      seen.push(...data.physicalPages);
      const survey = firstOpinion(data.physicalPages);
      for (const item of [
        ...Object.values(survey.dimensions),
        ...survey.strengths,
        ...survey.weaknesses,
        ...survey.opportunities,
      ])
        item.pages = [data.physicalPages[0]];
      return stream(body.model, survey);
    }
    if (data.survey) {
      roles.push("director");
      assert.equal(body.model, "gpt-6.1-terra");
      assert.equal(body.reasoning_effort, "high");
      assert.equal(data.survey.length, 43);
      assert.equal(images.length, 4);
      assert.ok(
        caption.every((line: string) => line.includes("ordered overview")),
      );
      assert.equal("criteria" in data, false);
      assert.equal("scores" in data, false);
      return stream(body.model, opinion);
    }
    if (!data.initialFindings) {
      roles.push("score");
      assert.equal(body.model, "gpt-6.1-sol");
      assert.equal(body.reasoning_effort, "medium");
      assert.equal(data.criteria.length, 25);
      assert.equal(data.independentEditorialReview.observations.length, 43);
      assert.equal(images.length, 43);
      assert.match(system, /rather than the next higher anchor/);
      assert.deepEqual(
        Object.keys(body.response_format.json_schema.schema.properties),
        ["findings"],
      );
      return stream(body.model, { findings: source });
    }
    roles.push("audit");
    assert.equal(body.model, "gpt-6.1-terra");
    assert.equal(body.reasoning_effort, "high");
    assert.equal(data.initialFindings.length, 25);
    assert.equal(data.calculatedScores.overall, 75);
    assert.equal(data.calculatedScores.principles[2].maximum, 30);
    assert.match(data.contradictionsToInvestigate[0], /^design:/);
    assert.equal(
      caption.filter((line: string) => line.includes("2400px original render"))
        .length,
      3,
    );
    assert.match(system, /unsupported generosity or unsupported harshness/);
    const answer = {
      finding: "The opening is a synthetic example of an identified outcome.",
      page: 1,
      access: "easy",
    };
    return stream(body.model, {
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
  });
  const fixture: BundleJob = {
    framework: "report",
    tier: "ultimate",
    compact: true,
    requested_model: "openai/gpt-6.1-sol",
    methodology_version: REPORT_VERSION,
    designProtocol: designIntelligence.protocol,
    sections: [],
    pages,
    file_bytes: bytes,
    loadImages: async (ids) =>
      ids.map((page) => ({
        page,
        dataUrl: "data:image/jpeg;base64,AA==",
        view: "complete physical page, 1600px width",
      })),
  };
  const evidence: NonNullable<BundleJob["visualEvidence"]> = [];
  const stages: BundleStage["name"][] = [];
  const run = (checkpoint?: BundleJob["checkpoint"]) =>
    analyseBundleStep(
      { ...fixture, checkpoint, visualEvidence: evidence },
      () => {},
      undefined,
      (stage) => stages.push(stage.name),
    );
  evidence.push(...((await run()).observations ?? []));
  evidence.push(...((await run()).observations ?? []));
  const director = await run(),
    scored = await run(director.checkpoint);
  const checked = await run(scored.checkpoint);
  assert.deepEqual(roles, ["survey", "survey", "director", "score", "audit"]);
  assert.deepEqual(stages, [
    "visual_evidence",
    "visual_evidence",
    "visual_director",
    "scoring",
    "visual_audit",
  ]);
  assert.deepEqual(
    seen,
    pages.map((page) => page.page),
  );
  assert.equal(checked.result?.quality?.overall, 74.38);
  assert.equal(checked.result?.quality?.coverage, 25);
  assert.equal(checked.result?.designAudit?.initialScores?.length, 25);
  assert.equal(checked.result?.designAudit?.scoringPages?.length, 43);
  assert.deepEqual(
    checked.result?.designAudit?.corrections?.map((row) => [
      row.id,
      row.before,
      row.after,
    ]),
    [
      ["report.2.1", 3, 4],
      ["report.3.2", 3, 2],
    ],
  );
  caseState.invalid = true;
  await assert.rejects(run(scored.checkpoint), {
    code: "AI_SCHEMA_INVALID",
  });
  caseState.invalid = false;
  caseState.unresolved = true;
  await assert.rejects(run(scored.checkpoint), {
    code: "ART_EVIDENCE_INVALID",
    diagnostic: "Art director contradiction has no evidenced resolution",
  });
});
