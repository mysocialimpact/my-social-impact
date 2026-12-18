import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { z } from "zod";
import { structured } from "../src/lib/ai";
import { assessmentBudget } from "../src/lib/assessment-limits";
import { extractPages, readSnapshotPages } from "../src/lib/documents";
import { snapshotOcrPages } from "../src/lib/free-snapshot";

test("a largely readable PDF sends only its unreadable page as a rendered image", async (t) => {
  const pdf = await PDFDocument.create();
  pdf
    .addPage()
    .drawText(
      "The report documents the evidence behind its assessment of impact.",
    );
  pdf.addPage();
  pdf
    .addPage()
    .drawText(
      "The findings record how the organisation measured progress over time.",
    );
  const bytes = Buffer.from(await pdf.save());
  const pages = snapshotOcrPages(await extractPages(bytes));
  assert.deepEqual(
    pages.map((p) => p.page),
    [2],
  );

  const previousKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "release-test-fixture";
  t.after(() => {
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
  });
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
      assert.equal(String(url), "https://api.openai.com/v1/chat/completions");
      const { messages } = JSON.parse(String(init?.body));
      const content = messages.at(-1).content;
      assert.deepEqual(JSON.parse(content[0].text).pageMapping, [
        { excerpt: 1, original: 2 },
      ]);
      assert.equal(content.length, 3);
      assert.equal(content[2].type, "image_url");
      assert.match(content[2].image_url.url, /^data:image\//);
      return Response.json({
        model: "gpt-6.1-terra",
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
    },
  );

  const result = await readSnapshotPages(bytes, pages, {
    model: "openai/gpt-6.1-terra",
    reasoningEffort: "low",
    maxOutputTokens: 6500,
  });
  assert.equal(result.data.pages[0].page, 2);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("Snapshot refuses raw PDF input before reserving budget or calling the provider", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {
    throw Error("The provider must not receive this request.");
  });
  await assert.rejects(
    assessmentBudget.run({ kind: "snapshot", id: "fixture", step: "ocr" }, () =>
      structured(
        z.object({ ok: z.boolean() }),
        "Transcribe",
        {},
        Buffer.from("fixture"),
      ),
    ),
    { code: "SNAPSHOT_REQUIRES_RENDERED_PAGES", retryable: false },
  );
  assert.equal(fetchMock.mock.callCount(), 0);
});
