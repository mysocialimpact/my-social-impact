import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { defaultCommercialPolicy } from "../src/lib/commercial-policy-types";
import {
  assessSnapshot,
  snapshotOcrPages,
  snapshotResult,
} from "../src/lib/free-snapshot";
import {
  editorialNotes,
  reviewPreview,
  snapshotPillars,
} from "../src/lib/review-editorial";
import { criteria } from "../src/lib/rubric";
import {
  getReview,
  createReview,
  deleteReview,
  startFramework,
  startUploadSnapshot,
} from "../src/lib/reviews";
import { database, query, transaction } from "../src/lib/db";
import { processOne, type ReviewResult } from "../src/lib/pipeline";
import {
  availableFreePerspectives,
  checkSnapshotCapacity,
  founderUpload,
  reserveSnapshot,
  type FreePerspective,
} from "../src/lib/snapshot-choice";
import type { Criterion, Page } from "../src/lib/assessment";

const page: Page = {
  page: 1,
  text: "The project recorded attendance at every session.",
  readable: true,
  extraction: "text",
};
function answer(framework: FreePerspective) {
  return {
    organisation: "Example Trust",
    reportTitle: "Outcomes review",
    reportingPeriod: "2025",
    observationEvidenceIds: ["P1.1"],
    observation:
      "The report records attendance, with less evidence of sustained change.",
    criteria: criteria(framework).map(({ id }) => ({
      id,
      status: "assessed" as const,
      score: 2,
      reason: "The source provides partial support.",
      evidenceIds: ["P1.1"],
    })),
  };
}

test("Snapshot checks numbered evidence against the original passages, independently of page numbers", async (t) => {
  const previous = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "synthetic-contract-only";
  t.after(() => {
    if (previous === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previous;
  });
  const pages = [
    { ...page, text: page.text.repeat(20) },
    { ...page, page: 2 },
  ];
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, init: RequestInit) => {
      const request = JSON.parse(String(init.body));
      const input = JSON.parse(request.messages[1].content[0].text);
      assert.deepEqual(
        input.passages.map((p: { id: string; page: number }) => [p.id, p.page]),
        [
          ["1", 1],
          ["2", 1],
          ["3", 2],
        ],
      );
      const fixture = answer("excellence");
      const output = {
        ...fixture,
        observationEvidenceIds: ["3"],
        criteria: Object.fromEntries(
          fixture.criteria.map(({ id, ...item }, i) => [
            id,
            { ...item, evidenceIds: [i === 0 ? "999" : "3"] },
          ]),
        ),
      };
      return Response.json({
        id: "fixture",
        model: request.model,
        usage: { prompt_tokens: 100, completion_tokens: 200 },
        choices: [
          {
            finish_reason: "stop",
            message: { content: JSON.stringify(output) },
          },
        ],
      });
    },
  );
  const { data, privateFindings } = await assessSnapshot(
    pages,
    "excellence",
    "1.0.0-snapshot-v1-excellence",
    "example.pdf",
    "openai/gpt-5.4-mini",
  );
  assert.equal(privateFindings[0].status, "unassessable");
  assert.deepEqual(privateFindings[1].evidence, [
    { page: 2, quote: page.text },
  ]);
  assert.equal(data.scores.excellence?.coverage, 19);
});

test("a snapshot uses the established scoring anchors and withholds a total at insufficient coverage", () => {
  for (const framework of ["claims", "excellence"] as const) {
    const input = answer(framework);
    let retained: Criterion[] = [];
    const make = (criteria: Parameters<typeof snapshotResult>[0]["criteria"]) =>
      snapshotResult(
        { ...input, criteria },
        [page],
        framework,
        "1.0.0-snapshot-v1-" + framework,
        "example.pdf",
        (findings) => {
          retained = findings;
        },
      );
    const result = make(input.criteria);
    assert.equal(retained.length, 20);
    assert.equal(retained[0].evidence[0].quote, page.text);
    assert.equal(result.scores[framework]?.overall, 50);
    assert.deepEqual(
      result.scores[framework]?.principles.map((p) => p.score),
      [10, 10, 10, 10, 10],
    );
    assert.ok(
      result.scores[framework]?.principles.every((p) => p.tests.length === 0),
    );
    assert.deepEqual(result.actions.actions, []);
    assert.deepEqual(result.readingNotes?.[0].evidence, [
      { page: 1, quote: page.text },
    ]);
    assert.throws(
      () =>
        snapshotResult(
          { ...input, observationEvidenceIds: ["P99.1"] },
          [page],
          framework,
          result.version,
          "draft.pdf",
        ),
      /Unverified observation/,
    );
    assert.deepEqual(Object.keys(result.scores), [framework]);
    assert.throws(
      () => make(input.criteria.map((c) => ({ ...c, evidenceIds: ["P8.34"] }))),
      /Unverified quotation/,
    );
    assert.throws(
      () => make(input.criteria.slice(1)),
      /Missing or duplicated criteria/,
    );
    const partial = make(
      input.criteria.map((c, i) =>
        i < 4
          ? {
              ...c,
              status: "unassessable",
              score: null,
              evidenceIds: [],
              reason: "The source table could not be read.",
            }
          : c,
      ),
    );
    assert.equal(partial.scores[framework]?.overall, null);
    assert.equal(partial.scores[framework]?.provisional, true);
  }
});

test("a free snapshot only transcribes unreadable pages, with at most five spread across the source", () => {
  const unreadable = Array.from({ length: 21 }, (_, i) => ({
    ...page,
    page: i + 1,
    readable: false,
  }));
  assert.deepEqual(snapshotOcrPages([page]), []);
  assert.deepEqual(
    snapshotOcrPages(unreadable).map((p) => p.page),
    [1, 6, 11, 16, 21],
  );
});

test(
  "snapshot pipeline binds competing free choices, reuses results, logs actual model usage and preserves historical access",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    process.env.REVIEWS_ENABLED = "true";
    process.env.OPENAI_API_KEY = "synthetic-contract-only";
    const owner = "qa-snapshot-" + randomUUID();
    const user = {
      id: owner,
      email: owner + "@example.test",
      name: "QA snapshot",
      founder: false,
      emailVerified: true,
    };
    const pdf = await PDFDocument.create();
    pdf.addPage().drawText(page.text);
    pdf.addPage();
    const bytes = Buffer.from(await pdf.save());
    const start = () =>
      createReview(
        user,
        bytes,
        "example.pdf",
        true,
        false,
        null,
        true,
        "snapshot_v1",
        "sorp2026",
        {
          stage: "draft",
          priorities: "Help readers understand attendance figures.",
        },
      );
    await query("INSERT INTO director.users(id,email,name) VALUES($1,$2,$3)", [
      owner,
      user.email,
      user.name,
    ]);
    const oldFetch = globalThis.fetch;
    let requests = 0;
    let ocrRequests = 0;
    globalThis.fetch = async (url, init) => {
      assert.equal(String(url), "https://api.openai.com/v1/chat/completions");
      const body = JSON.parse(String(init?.body));
      const prompt = JSON.parse(body.messages[1].content[0].text);
      if (prompt.pageMapping) {
        const content = body.messages[1].content;
        assert.deepEqual(prompt.pageMapping, [{ excerpt: 1, original: 2 }]);
        assert.equal(
          content.filter((part: { type: string }) => part.type === "image_url")
            .length,
          1,
        );
        assert.equal(
          content.some((part: { type: string }) => part.type === "file"),
          false,
        );
        ocrRequests++;
        return Response.json({
          id: "fixture-ocr",
          model: "gpt-fixture-recorded",
          usage: { prompt_tokens: 800, completion_tokens: 100 },
          choices: [
            {
              finish_reason: "stop",
              message: {
                content: JSON.stringify({
                  pages: [
                    {
                      page: 2,
                      text: "[Blank page]",
                      extraction: "ocr",
                      readable: true,
                    },
                  ],
                  observations: [],
                }),
              },
            },
          ],
        });
      }

      assert.deepEqual(
        prompt.criteria.map((c: { id: string }) => c.id),
        criteria(prompt.framework).map((c) => c.id),
      );
      assert.deepEqual(prompt.authorContext, {
        stage: "draft",
        priorities: "Help readers understand attendance figures.",
      });
      assert.equal(prompt.passages[0].id, "1");
      requests++;
      const fixture = answer(prompt.framework);
      fixture.observationEvidenceIds = ["1"];
      for (const item of fixture.criteria) item.evidenceIds = ["1"];
      const keyed = Object.fromEntries(
        fixture.criteria.map(({ id, ...criterion }) => [id, criterion]),
      );
      keyed[fixture.criteria[0].id].evidenceIds = ["999"];
      return Response.json({
        id: "fixture",
        model: "gpt-fixture-recorded",
        usage: { prompt_tokens: 400, completion_tokens: 200 },
        choices: [
          {
            finish_reason: "stop",
            message: {
              content: JSON.stringify({ ...fixture, criteria: keyed }),
            },
          },
        ],
      });
    };
    try {
      const root = await start();
      const rootRow = await getReview(user, root.id);
      assert.equal(rootRow.commercial_model, "snapshot_v1");
      assert.equal(rootRow.quality_consent, false);
      assert.equal(
        (
          await query<{ entry_platform: string }>(
            "SELECT entry_platform FROM director.reports WHERE id=$1",
            [rootRow.report_id],
          )
        )[0].entry_platform,
        "sorp2026",
      );
      assert.equal(await processOne(root.id), true);
      assert.equal(requests, 0);
      await assert.rejects(startFramework(user, root.id, "report"), {
        code: "UPGRADE_REQUIRED",
      });
      const choices = ["claims", "excellence"] as const;
      const attempts = await Promise.allSettled(
        choices.map((f) => startFramework(user, root.id, f)),
      );
      assert.equal(attempts.filter((a) => a.status === "fulfilled").length, 1);
      const index = attempts.findIndex((a) => a.status === "fulfilled");
      const selected = choices[index],
        other = choices[1 - index];
      assert.equal(selected, "excellence");
      const child = await startFramework(user, root.id, selected);
      assert.equal((await startUploadSnapshot(user, root.id))?.id, child.id);
      assert.equal(child.created, false);
      await transaction(async (c) => {
        await assert.rejects(checkSnapshotCapacity(c, [owner], 1), {
          code: "REVIEWS_IN_PROGRESS",
        });
        await c.query(
          "UPDATE director.reviews SET updated_at=now()-interval '2 hours' WHERE id=$1",
          [child.id],
        );
        await checkSnapshotCapacity(c, [owner], 1);
        await c.query(
          "UPDATE director.reviews SET status='failed' WHERE id=$1",
          [child.id],
        );
        await checkSnapshotCapacity(c, [owner], 1);
      });
      assert.equal((await startUploadSnapshot(user, root.id))?.id, child.id);
      assert.equal((await getReview(user, child.id)).status, "queued");

      assert.equal(await processOne(child.id), true);
      assert.equal(await processOne(child.id), true);
      assert.equal(await processOne(child.id), false);
      const result = await getReview(user, child.id);
      assert.equal(result.status, "complete");
      const saved = result.result as ReviewResult;
      assert.equal(saved.scores[selected]?.overall, 50);
      assert.equal(saved.scores[selected]?.coverage, 19);
      assert.equal(saved.scores[other], undefined);
      assert.equal(saved.actions.actions.length, 0);
      assert.equal(requests, 1);
      const events = await query<{ model: string; cost_usd: string }>(
        "SELECT model,cost_usd FROM director.processing_events WHERE review_id=$1 AND model IS NOT NULL",
        [child.id],
      );
      assert.equal(ocrRequests, 1);
      assert.equal(events.length, 2);
      assert.equal(events[0].model, "gpt-fixture-recorded");
      assert.ok(Number(events[0].cost_usd) > 0);
      assert.equal((await start()).id, root.id);
      await deleteReview(user, root.id);
      const reused = await start();
      const restored = await getReview(user, reused.id);
      assert.deepEqual(
        await availableFreePerspectives(user, restored.report_id as string),
        [selected],
      );
      await assert.rejects(startFramework(user, reused.id, other), {
        code: "UPGRADE_REQUIRED",
      });
      await startFramework(user, reused.id, selected);
      assert.equal(requests, 1);
      // Validate founder limits transactionally; other tests never see these temporary settings.
      const nextPdf = await PDFDocument.create();
      nextPdf
        .addPage()
        .drawText(
          "A revised annual report with new figures for the following year.",
        );
      const next = await createReview(
        user,
        Buffer.from(await nextPdf.save()),
        "revised.pdf",
        true,
        false,
        null,
        true,
        "snapshot_v1",
      );
      const candidate = await getReview(user, next.id);
      const rollback = new Error("Roll back temporary policy.");
      await assert.rejects(
        transaction(async (c) => {
          const setPolicy = (freeClaims: boolean, freeReports: number) =>
            c.query(
              "UPDATE director.commercial_policy SET settings=$1 WHERE singleton",
              [
                JSON.stringify({
                  ...defaultCommercialPolicy,
                  freeClaims,
                  freeReports,
                }),
              ],
            );
          await setPolicy(false, 3);
          await assert.rejects(
            reserveSnapshot(c, user, candidate.report_id as string, "claims"),
            { code: "FREE_PERSPECTIVE_UNAVAILABLE" },
          );
          await setPolicy(true, 1);
          await assert.rejects(
            reserveSnapshot(c, user, candidate.report_id as string, "claims"),
            { code: "FREE_PERSPECTIVE_UNAVAILABLE" },
          );
          await assert.rejects(
            reserveSnapshot(
              c,
              user,
              candidate.report_id as string,
              "excellence",
            ),
            { code: "REVIEW_ALLOWANCE" },
          );
          await setPolicy(true, 3);
          await reserveSnapshot(
            c,
            user,
            candidate.report_id as string,
            "excellence",
          );
          throw rollback;
        }),
        rollback,
      );
      // A pre-rollout record keeps the previously promised three frameworks.
      await deleteReview(user, reused.id);
      const archived = await createReview(
        user,
        bytes,
        "legacy.pdf",
        true,
        false,
        null,
        true,
        "legacy",
      );
      const reopened = await start();
      assert.equal(archived.id, reopened.id);
      await startFramework(user, reopened.id, "report");
      assert.equal(
        (await getReview(user, reopened.id)).commercial_model,
        "legacy",
      );
    } finally {
      globalThis.fetch = oldFetch;
      await query("DELETE FROM director.reports WHERE owner_id=$1", [owner]);
      await query("DELETE FROM director.users WHERE id=$1", [owner]);
      await database().end();
    }
  },
);

test("rank pillars across both columns even when a weak pillar contains a perfect answer", () => {
  const input = answer("excellence");
  const scores = [4, 1, 1, 1, 1, 1, 1, 0, 3, 3, 3, 3, 3, 3, 2, 2, 3, 3, 3, 2];
  const result = snapshotResult(
    {
      ...input,
      criteria: input.criteria.map((c, i) => ({
        ...c,
        score: scores[i],
        status: scores[i] ? "assessed" : "not_demonstrated",
        reason: "Evidence for " + c.id,
      })),
    },
    [page],
    "excellence",
    "1.0.0-snapshot-v1-excellence",
    "sample.pdf",
  );
  const preview = reviewPreview(result, "excellence");
  assert.deepEqual(
    preview.areas.map((a) => a.percent),
    [44, 19, 75, 63, 69],
  );
  assert.equal(preview.rating?.percent, 54);
  assert.deepEqual(
    preview.strengths.map((n) => n.heading),
    ["Data", "Communications"],
  );
  const selected = editorialNotes(result, "excellence");
  assert.deepEqual(
    selected.map((n) => n.heading),
    ["Data", "Communications", "Leadership", "Purpose"],
  );
  assert.deepEqual(
    selected.map((n) => n.detail),
    [
      "Evidence for excellence.3.1",
      "Evidence for excellence.5.1",
      "Evidence for excellence.2.4",
      "Evidence for excellence.1.2",
    ],
  );
  const pillars = snapshotPillars(result, "excellence");
  assert.equal(Object.keys(pillars).length, 5);
  assert.ok(pillars.Communications.some((note) => note.evidence[0].page === 1));
  assert.ok(preview.observations.Communications.includes("excellence.5"));
  assert.equal(typeof preview.observations.Communications, "string");

  // Older reports keep just their original four notes, without criterion scores.
  const saved = {
    ...result,
    snapshotObservations: undefined,
    readingNotes: [
      {
        ...result.readingNotes![0],
        question: criteria("excellence")[0].question,
      },
      result.readingNotes![0],
      result.readingNotes![3],
      result.readingNotes![2],
    ],
  };
  const before = structuredClone(saved);
  assert.deepEqual(
    editorialNotes(saved, "excellence").map((n) => n.heading),
    ["Data", "Leadership", "Purpose"],
  );
  assert.deepEqual(
    reviewPreview(saved, "excellence").strengths.map((n) => n.heading),
    ["Data"],
  );
  assert.deepEqual(saved, before);
});

test("do not invent strengths, gaps or criticism of unreadable pages", () => {
  for (const fw of ["excellence", "claims"] as const) {
    const input = answer(fw);
    for (const score of [1, 2, 3, 4, null]) {
      const result = snapshotResult(
        {
          ...input,
          criteria: input.criteria.map((c) => ({
            ...c,
            score,
            status: score === null ? "unassessable" : "assessed",
            evidenceIds: score === null ? [] : c.evidenceIds,
          })),
        },
        [page],
        fw,
        "1.0.0-snapshot-v1-" + fw,
        "sample.pdf",
      );
      const notes = editorialNotes(result, fw);
      assert.equal(
        notes.filter((n) => n.strength).length,
        score !== null && score >= 3 ? 2 : 0,
      );
      assert.equal(
        notes.filter((n) => !n.strength).length,
        score !== null && score < 3 ? 2 : 0,
      );
      assert.equal(new Set(notes.map((n) => n.heading)).size, notes.length);
    }
  }
});

test("saved snapshots keep each pillar in one column across all combinations of five score bands", () => {
  const input = answer("excellence");
  const result = snapshotResult(
    input,
    [page],
    "excellence",
    "1.0.0-snapshot-v1-excellence",
    "sample.pdf",
  );
  const pillars = result.scores.excellence!.principles;
  const questions = criteria("excellence");
  // Simulate older results with opposing findings and never infer missing evidence.
  delete result.snapshotObservations;
  result.readingNotes = pillars.flatMap((p, i) =>
    ["A point to build on", "As you revise"].map((focus, j) => ({
      focus,
      question: questions[4 * i + j].question,
      detail: p.name,
      evidence: [{ page: 1, quote: page.text }],
    })),
  );
  for (let n = 0; n < 5 ** 5; n++) {
    pillars.forEach((p, i) => {
      p.score = [null, 8.75, 10, 12.5, 20][Math.floor(n / 5 ** i) % 5];
    });
    const notes = editorialNotes(result, "excellence");
    assert.equal(new Set(notes.map((x) => x.heading)).size, notes.length);
    const eligible = pillars
      .map((p) => p.score)
      .filter((x): x is number => x !== null && x >= 12)
      .sort((a, b) => b - a)
      .slice(0, 2);
    assert.deepEqual(
      notes.filter((x) => x.strength).map((x) => x.percent),
      eligible.map((x) => Math.round(5 * x)),
    );
    assert.ok(notes.every((x) => x.strength || x.percent < 100));
  }
  result.readingNotes.forEach((n) => {
    n.evidence = [];
  });
  assert.deepEqual(editorialNotes(result, "excellence"), []);
});

test("a strong pillar can also have a specific, consequential reporting gap", () => {
  const input = answer("excellence");
  const marks = [4, 4, 4, 0, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 2, 0];
  const result = snapshotResult(
    {
      ...input,
      criteria: input.criteria.map((item, i) => ({
        ...item,
        score: marks[i],
        status: marks[i] === 0 ? "not_demonstrated" : "assessed",
      })),
    },
    [page],
    "excellence",
    "1.0.0-snapshot-v1-excellence",
    "example.pdf",
  );
  const notes = editorialNotes(result, "excellence");
  assert.equal(notes[0].heading, "Purpose");
  const gap = notes.find(
    (note) => note.question === criteria("excellence")[3].question,
  );
  assert.ok(gap);
  assert.equal(gap.strength, false);
  assert.equal(gap.heading, gap.question);
  assert.equal(gap.criterionScore, 0);
});

test("Only verified founder identities can rehearse in customer mode", () => {
  const user = {
    id: "founder_marcus_warry",
    email: "test@example.test",
    name: "Test",
    founder: false,
    founderInUserMode: true as const,
    emailVerified: true,
  };
  assert.equal(founderUpload(user), true);
  assert.equal(founderUpload({ ...user, id: "customer" }), false);
  assert.equal(founderUpload({ ...user, emailVerified: false }), false);
  assert.equal(founderUpload({ ...user, founderInUserMode: undefined }), false);
});
