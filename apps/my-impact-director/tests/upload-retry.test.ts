import { test } from "node:test";
import assert from "node:assert/strict";
import { transientUploadStatus } from "../src/components/upload-transfer";
test("only transient upload failures are retried", () => {
  for (const code of [0, 408, 429, 500, 502, 503, 504])
    assert.equal(transientUploadStatus(code), true);
  for (const code of [200, 400, 401, 403, 404, 409, 413, 422])
    assert.equal(transientUploadStatus(code), false);
});

test("an interrupted chunk is retried before continuing to the next chunk", async () => {
  const { transferFile } = await import("../src/components/upload-transfer");
  const original = globalThis.XMLHttpRequest;
  const sent: string[] = [];
  class FakeRequest {
    upload = {};
    status = 200;
    responseText = "";
    timeout = 0;
    onload?: () => void;
    onerror?: () => void;
    url = "";
    open(_method: string, url: string) {
      this.url = url;
    }
    setRequestHeader() {}
    getResponseHeader() {
      return null;
    }
    send() {
      sent.push(this.url);
      queueMicrotask(() =>
        sent.length === 1 ? this.onerror?.() : this.onload?.(),
      );
    }
  }
  globalThis.XMLHttpRequest = FakeRequest as unknown as typeof XMLHttpRequest;
  try {
    const transfer = {
      file: new File(["abcdef"], "report.pdf"),
      id: "test",
      chunkSize: 3,
      completed: new Set<number>(),
    };
    let progress = 0;
    await transferFile(transfer, (value) => {
      progress = value;
    });
    assert.deepEqual(sent, [
      "/api/uploads/test?part=0",
      "/api/uploads/test?part=0",
      "/api/uploads/test?part=1",
    ]);
    assert.deepEqual([...transfer.completed], [0, 1]);
    assert.equal(progress, 100);
  } finally {
    globalThis.XMLHttpRequest = original;
  }
});
