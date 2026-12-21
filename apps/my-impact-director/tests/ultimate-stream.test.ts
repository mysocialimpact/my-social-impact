import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { z } from "zod";
import { structured } from "../src/lib/ai";

function fixture(t: TestContext) {
  const before = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "stream-test-no-provider";
  t.after(() => {
    if (before === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = before;
  });
}
const request = () =>
  structured(
    z.object({ text: z.string() }).strict(),
    "Synthetic test only",
    {},
    undefined,
    [],
    {
      model: "openai/gpt-6-astra",
      reasoningEffort: "high",
      maxOutputTokens: 24000,
      streamAssessment: true,
    },
  );
const event = (data: unknown) =>
  "data: " +
  JSON.stringify({
    id: "fixture-id",
    model: "gpt-6-astra",
    ...(data as object),
  }) +
  "\r\n\r\n";
const part = (content: string) =>
  event({ choices: [{ index: 0, delta: { content }, finish_reason: null }] });
const finish = event({
  choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
});
const usage = event({
  usage: {
    prompt_tokens: 150,
    completion_tokens: 50,
    prompt_tokens_details: { cached_tokens: 70 },
    completion_tokens_details: { reasoning_tokens: 22 },
  },
  choices: [],
});

test("Ultimate reads one direct stream past the previous timeout, reconstructs split UTF-8 and meters the final event", async (t) => {
  fixture(t);
  const clock = t.mock.method(
    AbortSignal,
    "timeout",
    (_delay: number) => new AbortController().signal,
  );
  const before = Date.now();
  const now = t.mock.method(Date, "now", () => before);
  const stream =
    part('{"text":"£29 ') +
    part('review"}') +
    finish +
    usage +
    "data: [DONE]\r\n\r\n";
  const bytes = new TextEncoder().encode(stream);
  const calls = t.mock.method(
    globalThis,
    "fetch",
    async (_url: Parameters<typeof fetch>[0], _init?: RequestInit) =>
      new Response(
        new ReadableStream({
          start(c) {
            const cut = bytes.indexOf(0xc2) + 1;
            c.enqueue(bytes.slice(0, cut));
            now.mock.mockImplementation(() => before + 215_000);
            c.enqueue(bytes.slice(cut, cut + 39));
            c.enqueue(bytes.slice(cut + 39));
            c.close();
          },
        }),
        { headers: { "content-type": "text/event-stream" } },
      ),
  );
  const result = await request();
  assert.equal(calls.mock.callCount(), 1);
  const [url, options] = calls.mock.calls[0].arguments;
  assert.equal(url, "https://api.openai.com/v1/chat/completions");
  const payload = JSON.parse(String(options?.body));
  assert.equal(payload.model, "gpt-6-astra");
  assert.equal(payload.reasoning_effort, "high");
  assert.equal(payload.store, false);
  assert.equal(payload.stream, true);
  assert.deepEqual(payload.stream_options, { include_usage: true });
  assert.equal(clock.mock.calls[0].arguments[0], 630_000);
  assert.equal(result.data.text, "£29 review");
  assert.deepEqual(result.usage, {
    model: "gpt-6-astra",
    responseId: "fixture-id",
    inputTokens: 150,
    outputTokens: 50,
    reasoningTokens: 22,
    cachedInputTokens: 70,
    duration: 215000,
    cost: 150 * 0.00001 + 50 * 0.00005,
  });
});

test("partial, errored or timed-out streams cannot publish partial results or start a blind retry", async (t) => {
  fixture(t);
  const partial = part('{"text":"incomplete"}');
  let stream = partial;
  const calls = t.mock.method(globalThis, "fetch", async () => {
    if (!stream) throw new DOMException("test timeout", "TimeoutError");
    return new Response(stream);
  });
  for (stream of [
    partial,
    partial + "data: [DONE]\n\n",
    partial + event({ error: { message: "interrupted" } }),
    partial + "data: {\n\n",
    "",
  ]) {
    await assert.rejects(request(), {
      code: stream ? "AI_STREAM_INTERRUPTED" : "AI_TIMEOUT",
      retryable: false,
    });
  }
  assert.equal(calls.mock.callCount(), 5);
});

test("all paid entry points budget enough runtime and a longer lease protects each method", async () => {
  for (const route of ["", "worker/", "webhook/"]) {
    const source = await readFile(
      new URL(
        "../src/app/api/assessment-checkout/" + route + "route.ts",
        import.meta.url,
      ),
      "utf8",
    );
    assert.match(source, /export const maxDuration = 800;/);
  }
  const worker = await readFile(
    new URL("../src/lib/paid-assessments.ts", import.meta.url),
    "utf8",
  );
  assert.match(
    worker,
    /generation=generation\+1,next_attempt_at=now\(\)\+interval '15 minutes'/,
  );
});

test("only settled length stops permit automatic recovery", async (t) => {
  fixture(t);
  const truncated =
    part('{"text":"cut') +
    event({ choices: [{ index: 0, delta: {}, finish_reason: "length" }] });
  let body = truncated + usage;
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  await assert.rejects(request(), { code: "AI_OUTPUT_LIMIT", retryable: true });
  body = truncated;
  await assert.rejects(request(), {
    code: "AI_STREAM_INTERRUPTED",
    retryable: false,
  });
});
