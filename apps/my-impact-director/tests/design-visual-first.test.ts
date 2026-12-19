import assert from "node:assert/strict";
import test from "node:test";
import {
  analyseBundleStep,
  type BundleStage,
} from "../src/lib/bundle-analysis";
import { paidPerspectiveScores } from "../src/lib/paid-perspective-scores";
import { REPORT_VERSION } from "../src/lib/report-methodology";
import { compactFixture } from "./compact-fixture";
import { firstOpinion } from "./fixtures/art-director";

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
      { choices: [], usage: { prompt_tokens: 100, completion_tokens: 55 } },
    ]
      .map(
        (part) =>
          "data: " + JSON.stringify({ model, id: "offline", ...part }) + "\n\n",
      )
      .join("") + "data: [DONE]\n\n",
  );
}

test("the new paid Design Review reads every page before Sol scoring and records an independent Terra audit", async (t) => {
  const previousKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "synthetic-only";
  t.after(() => {
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
  });
  const pages = Array.from({ length: 100 }, (_, index) => ({
    page: index + 1,
    readable: true,
    extraction: "text" as const,
    text: "The evaluation tracked weekly attendance throughout the programme.",
  }));
  const surveyed = new Set<number>();
  const routes: string[] = [];
  let agree = true;
  t.mock.method(global, "fetch", async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const data = JSON.parse(body.messages.at(-1).content[0].text);
    const images = body.messages
      .at(-1)
      .content.filter((item: { type: string }) => item.type === "image_url");
    assert.equal(body.stream, true);
    if (data.pages) {
      assert.equal(images.length, data.pages.length);
      assert.equal(body.model, "gpt-6.1-terra");
      assert.equal(body.reasoning_effort, "high");
      for (const page of data.pages) {
        assert.equal(surveyed.has(page), false);
        surveyed.add(page);
      }
      return stream(body.model, {
        observations: data.pages.map((page: number) => ({
          page,
          readable: true,
          description:
            "The layout places the attendance data beside the heading.",
        })),
      });
    }
    assert.equal(surveyed.size, 100);
    assert.ok(images.length);
    if (data.tests) {
      assert.equal(body.model, "gpt-6.1-sol");
      assert.equal(body.reasoning_effort, "medium");
      assert.equal(data.visualSurvey.length, 100);
      assert.ok(data.independentVisualJudgement);
      return compactFixture(body);
    }
    assert.equal(body.model, "gpt-6.1-terra");
    assert.equal(body.reasoning_effort, "high");
    if (!data.criteria) {
      const { observations: _notes, ...review } = firstOpinion();
      assert.equal(data.survey.length, 100);
      return stream(body.model, review);
    }
    assert.equal(data.criteria.length, 25);
    assert.equal(data.calculatedScore, 50);
    const answer = {
      finding: "Attendance is visible on the opening page.",
      page: 1,
      access: "easy",
    };
    return stream(body.model, {
      verdict:
        "The report presents the attendance figures in a coherent visual structure.",
      attention: "The opening draws attention to attendance figures.",
      scoreConsistency: agree ? "consistent" : "review_needed",
      scoreExplanation:
        "The audited judgement and criteria require an editorial decision.",
      readerTest: {
        outcomes: answer,
        scale: answer,
        limitations: answer,
        nextSteps: answer,
      },
    });
  });
  const job = {
    framework: "report",
    tier: "ultimate",
    compact: true,
    methodology_version: REPORT_VERSION,
    requested_model: "openai/gpt-6-astra",
    sections: [],
    pages,
    loadImages: async (numbers: number[]) =>
      numbers.map((page) => ({
        page,
        dataUrl: "data:image/jpeg;base64,AA==",
        view: "full physical page",
      })),
  } satisfies Parameters<typeof analyseBundleStep>[0];
  let checkpoint: Parameters<typeof analyseBundleStep>[0]["checkpoint"];
  const observations: NonNullable<
    Parameters<typeof analyseBundleStep>[0]["visualEvidence"]
  > = [];
  const apply = () =>
    analyseBundleStep(
      { ...job, checkpoint, visualEvidence: observations },
      () => {},
      undefined,
      (stage: BundleStage) => routes.push(stage.name),
    );
  for (let step = 0; step < 6; step++) {
    const next = await apply();
    assert.equal(next.result, undefined);
    if (next.checkpoint) checkpoint = next.checkpoint;
    observations.push(...(next.observations ?? []));
  }
  const complete = await apply();
  assert.deepEqual(routes, [
    "visual_evidence",
    "visual_evidence",
    "visual_evidence",
    "visual_evidence",
    "visual_director",
    "scoring",
    "visual_audit",
  ]);
  assert.equal(complete.result?.quality?.overall, 50);
  assert.equal(complete.result?.designAudit?.inspectedPages.length, 100);
  assert.deepEqual(
    paidPerspectiveScores("report", complete.result!)?.principles.map(
      (p) => p.maximum,
    ),
    [17.5, 17.5, 30, 17.5, 17.5],
  );

  agree = false;
  const withheld = await apply();
  assert.equal(withheld.result?.quality?.overall, null);
  assert.equal(withheld.result?.quality?.coverage, 25);
  assert.equal(
    withheld.result?.designAudit?.editorial.scoreConsistency,
    "review_needed",
  );
});
