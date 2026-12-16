import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { analyseBundleStep } from "../src/lib/bundle-analysis";
import { paidDocumentEvidence } from "../src/lib/paid-document-evidence";
import type { Page } from "../src/lib/assessment";

test("a multi-page visual survey preserves good observations and sends only outstanding pages on the next call", async () => {
  const pdf = await PDFDocument.create();
  const pages: Page[] = Array.from({ length: 36 }, (_, i) => {
    const text =
      i < 7
        ? "chart, scale and outcome evidence"
        : i < 13
          ? "case study and testimony"
          : "narrative about the impact programme";
    pdf.addPage([340, 490]).drawText(text);
    return { page: i + 1, text, extraction: "text", readable: true };
  });
  const bytes = Buffer.from(await pdf.save());
  const evidence = paidDocumentEvidence("isolated-test-report", pages);
  assert.equal(paidDocumentEvidence("isolated-test-report", pages), evidence);
  assert.notEqual(
    paidDocumentEvidence("different-private-report", pages),
    evidence,
  );
  assert.notEqual(
    paidDocumentEvidence("isolated-test-report", pages.slice(1)),
    evidence,
  );
  const job = {
    reportId: "isolated-test-report",
    framework: "report" as const,
    tier: "ultimate" as const,
    pages,
    file_bytes: bytes,
    sections: [],
    requested_model: "gpt-6-astra",
    batch: true,
  };
  const savedFetch = globalThis.fetch;
  const oldKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "synthetic-only";
  const sent: number[][] = [];
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://api.openai.com/v1/chat/completions");
    const body = JSON.parse(String(options?.body));
    const content = body.messages.at(-1).content;
    const input = JSON.parse(content[0].text);
    assert.equal(body.reasoning_effort, "high");
    assert.equal(body.model, "gpt-6-astra");
    assert.equal(body.store, false);
    assert.equal(
      content.filter((p: { type: string }) => p.type === "image_url").length,
      input.pages.length,
    );
    sent.push(input.pages);
    const observations = input.pages
      .filter((_: number, i: number) => sent.length !== 1 || i !== 2)
      .map((page: number) => ({
        page,
        readable: true,
        description:
          "The page presents legible headings and a clear reading order.",
      }));
    return Response.json({
      id: "simulated-visual",
      model: "gpt-6-astra",
      choices: [
        {
          finish_reason: "stop",
          message: { content: JSON.stringify({ observations }) },
        },
      ],
      usage: { prompt_tokens: 100, completion_tokens: 20 },
    });
  };
  try {
    const first = await analyseBundleStep(job, () => {});
    assert.equal(first.observations?.length, 9);
    assert.equal(first.issues?.length, 1);
    const second = await analyseBundleStep(
      { ...job, visualEvidence: first.observations },
      () => {},
    );
    assert.ok(second.observations?.length);
    assert.ok(sent[1].includes(sent[0][2]));
    assert.ok(
      sent[1].every((n) => !first.observations?.some((o) => o.page === n)),
    );
    assert.equal(second.retry, false);
  } finally {
    globalThis.fetch = savedFetch;
    if (oldKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = oldKey;
  }
});
