import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PDFDocument,
  PDFDict,
  StandardFonts,
  PDFName,
  PDFRawStream,
  PDFHexString,
} from "pdf-lib";
import { MAX_FILE, extractPages, validatePdf } from "../src/lib/documents";
import { publicUrl, assertPublicAddress } from "../src/lib/public-fetch";
import { sameOrigin, secretMatches, readJson } from "../src/lib/security";
import { verifyCandidate } from "../src/lib/discovery";
test("real generated PDF extracts physical pages in order", async () => {
  const d = await PDFDocument.create(),
    f = await d.embedFont(StandardFonts.Helvetica);
  for (const text of [
    "We trained 2,000 people during the reporting year.",
    "We did not yet measure changes in household income.",
  ])
    d.addPage().drawText(text, { font: f, size: 12, x: 40, y: 700 });
  const bytes = Buffer.from(await d.save());
  const p = await extractPages(bytes);
  assert.equal(p.length, 2);
  assert.equal(p[1].page, 2);
  assert.match(p[1].text, /household income/);
});
test("missing PDF glyphs preserve boundaries and can be stored in JSONB", async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc
    .addPage()
    .drawText("We worked with 12X34 pupils over the reporting year.", { font });
  doc.addPage().drawText("X".repeat(50), { font });
  await doc.flush();
  // Replicate a real report's font mapping an unknown character to NUL.
  const cmap = doc.context.stream(
    "begincmap\n1 begincodespacerange\n<00> <FF>\nendcodespacerange\n1 beginbfchar\n<58> <0000>\nendbfchar\nendcmap",
  );
  doc.context
    .lookup(font.ref, PDFDict)
    .set(PDFName.of("ToUnicode"), doc.context.register(cmap));
  const [first, second] = await extractPages(Buffer.from(await doc.save()));
  assert.equal(
    first.text,
    "We worked with 12\uFFFD34 pupils over the reporting year.",
  );
  assert.equal(first.readable, true);
  assert.equal(second.page, 2);
  assert.equal(second.readable, false);
});
test("scanned blank page is identified for visual extraction", async () => {
  const d = await PDFDocument.create();
  d.addPage();
  const p = await extractPages(Buffer.from(await d.save()));
  assert.equal(p[0].readable, false);
});
test("rejects invalid file type, oversized and truncated PDFs", async () => {
  await assert.rejects(() => validatePdf(Buffer.from("not a PDF"), "file.pdf"));
  await assert.rejects(() =>
    validatePdf(Buffer.alloc(MAX_FILE + 1), "file.pdf"),
  );
  await assert.rejects(() =>
    validatePdf(Buffer.from("%PDF-1.7 " + "x".repeat(50)), "file.pdf"),
  );
  await assert.rejects(() =>
    validatePdf(
      Buffer.from("%PDF-1.7 " + "x".repeat(50) + " %%EOF"),
      "file.exe",
    ),
  );
});
test("binary streams containing /JS are accepted while real compressed script actions are rejected", async () => {
  const d = await PDFDocument.create();
  d.addPage();
  const raw = PDFRawStream.of(
    d.context.obj({}),
    Buffer.from([0, 255, 47, 74, 83, 0, 128, 255]),
  );
  const ref = d.context.register(raw);
  d.catalog.set(PDFName.of("CustomPayload"), ref);
  d.catalog.set(
    PDFName.of("ResourceLabels"),
    d.context.obj({ JS: PDFName.of("JavaScript") }),
  );
  const benign = Buffer.from(await d.save({ useObjectStreams: false }));
  assert.ok(benign.includes(Buffer.from("/JS")));
  await validatePdf(benign, "ordinary.pdf");
  d.catalog.set(
    PDFName.of("OpenAction"),
    d.context.register(
      d.context.obj({
        S: PDFName.of("JavaScript"),
        JS: PDFHexString.fromText("app.alert('test')"),
      }),
    ),
  );
  await assert.rejects(
    async () => validatePdf(Buffer.from(await d.save()), "script.pdf"),
    { status: 400 },
  );
});
test("SSRF safeguards reject credentials, schemes, local names and reserved IP ranges", () => {
  for (const u of [
    "http://example.com",
    "https://user:pass@example.com",
    "file:///etc/passwd",
    "https://localhost",
    "https://foo.local",
    "https://example.com:8443",
  ])
    assert.throws(() => publicUrl(u));
  for (const ip of [
    "127.0.0.1",
    "10.0.0.1",
    "169.254.169.254",
    "192.168.1.1",
    "::1",
    "::ffff:127.0.0.1",
    "fe80::1",
    "0.0.0.0",
  ])
    assert.throws(() => assertPublicAddress(ip));
  assert.doesNotThrow(() => assertPublicAddress("8.8.8.8"));
});
test("CSRF rejects absent or foreign Origin; secrets use exact equality", () => {
  process.env.APP_ORIGIN = "https://myimpactdirector.com";
  assert.throws(() =>
    sameOrigin(
      new Request("https://myimpactdirector.com/api/reviews", {
        method: "POST",
      }),
    ),
  );
  assert.throws(() =>
    sameOrigin(
      new Request("https://myimpactdirector.com/api/reviews", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      }),
    ),
  );
  assert.doesNotThrow(() =>
    sameOrigin(
      new Request("https://myimpactdirector.com/api/reviews", {
        method: "POST",
        headers: { origin: "https://myimpactdirector.com" },
      }),
    ),
  );
  assert.equal(secretMatches("x", "x"), true);
  assert.equal(secretMatches("", ""), false);
  assert.equal(secretMatches("different", "x"), false);
});
test("forged and expired discovery confirmations fail closed", () => {
  process.env.CRON_SECRET = "test-only-secret";
  assert.throws(() =>
    verifyCandidate("user", {
      url: "https://example.org/report.pdf",
      token: "0".repeat(64),
      expires: Date.now() + 10000,
    }),
  );
  assert.throws(() =>
    verifyCandidate("user", {
      url: "https://example.org/report.pdf",
      token: "0".repeat(64),
      expires: Date.now() - 1,
    }),
  );
});

test("JSON body limit counts streamed UTF-8 bytes before parsing", async () => {
  assert.deepEqual(
    await readJson(
      new Request("https://example.com", {
        method: "POST",
        body: '{"ok":true}',
      }),
    ),
    { ok: true },
  );
  await assert.rejects(
    () =>
      readJson(
        new Request("https://example.com", {
          method: "POST",
          body: JSON.stringify("é".repeat(10)),
        }),
        15,
      ),
    /too large/,
  );
  await assert.rejects(
    () =>
      readJson(
        new Request("https://example.com", { method: "POST", body: "invalid" }),
      ),
    /check the information/,
  );
});

test("snapshot accepts a long annual report without dropping physical pages or text", async () => {
  const d = await PDFDocument.create();
  const font = await d.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= 172; i++) {
    const page = d.addPage();
    const line =
      `Page ${i} evidence: ` +
      "We measured outcomes and published evidence. ".repeat(2);
    for (let j = 0; j < 32; j++)
      page.drawText(line, { font, size: 8, x: 10, y: 750 - j * 20 });
  }
  const bytes = Buffer.from(await d.save());
  const pages = await extractPages(bytes);
  assert.equal(pages.length, 172);
  assert.match(pages[171].text, /Page 172 evidence/);
  assert.ok(pages.reduce((n, p) => n + p.text.length, 0) > 240000);
  await assert.rejects(() => extractPages(bytes, false), {
    code: "PDF_TEXT_LIMIT",
  });
});

test("report beyond the public page limit receives a specific rejection", async () => {
  const d = await PDFDocument.create();
  for (let i = 0; i < 251; i++) d.addPage();
  const bytes = Buffer.from(await d.save());
  await assert.rejects(() => validatePdf(bytes, "long.pdf"), {
    code: "PDF_PAGE_LIMIT",
  });
});
