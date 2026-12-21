// Intercept all product API calls. No test emails, reviews or purchases.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const base = process.argv[2] || "http://localhost:3407";
const b = await chromium.launch();
try {
  for (const width of [390, 1280]) {
    let p = await b.newPage({ viewport: { width, height: 900 } });
    p.setDefaultTimeout(30000);
    let count = 0,
      parts = 0;
    await p.route("**/api/**", async (r) => {
      const path = new URL(r.request().url()).pathname;
      if (path === "/api/uploads")
        return r.fulfill({ json: { id: "test", chunkSize: 3000000 } });
      if (path === "/api/uploads/test") {
        if (r.request().method() === "PUT") {
          parts++;
          return r.fulfill({ json: { ok: true } });
        }
        count++;
        return r.fulfill({
          status: count === 1 ? 503 : 429,
          json: {
            code: count === 1 ? "UNEXPECTED" : "REVIEW_ALLOWANCE",
            error:
              count === 1
                ? "We couldn’t finish that step. Please try again."
                : "You’ve used your free reviews for the last 24 hours.",
            reference: "MID-012345abc123",
          },
        });
      }
      if (path === "/api/uploads/link")
        return r.fulfill({ status: 503, json: { error: "Failed to fetch" } });
      return r.fulfill({ json: { user: null } });
    });
    await p.goto(base + "/great-british-impact-challenge", {
      waitUntil: "domcontentloaded",
    });
    let f = p.locator("input[type=file]").first();
    await f.waitFor({ state: "attached" });
    await p.waitForLoadState("load");
    await f.setInputFiles({
      name: "qa.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.concat([Buffer.from("%PDF-1.5"), Buffer.alloc(3000100)]),
    });
    let section = p.locator(".upload-failure").first();
    await section.getByText(/Oh dear/).waitFor();
    assert.match(
      await section.locator('a[href^="mailto:"]').getAttribute("href"),
      /MID-012345abc123$/,
    );
    assert.equal(
      await section.getByRole("button", { name: /Change report/ }).count(),
      1,
    );
    await section.getByRole("button", { name: /Resume assessment/ }).click();
    await section.getByText(/used your free/).waitFor();
    assert.equal(await section.getByText(/Oh dear/).count(), 0);
    assert.equal(parts, 2);
    assert.equal(count, 2);
    assert.equal(
      await section
        .getByRole("link", { name: /saved results/ })
        .getAttribute("href"),
      "/reviews",
    );
    console.log(width, "resume, email, allowance, saved results passed");
    await p
      .getByRole("button", { name: /Paste a report link/ })
      .first()
      .click();
    await p
      .locator("input[type=url]")
      .first()
      .fill("https://example.org/report.pdf");
    await p.locator("input[type=url]").first().press("Enter");
    await section.getByText(/Oh dear/).waitFor();
    assert.equal(await section.getByText(/Failed to fetch/).count(), 0);
    console.log(width, "link failure passed");
    await p.close();
  }
  let p = await b.newPage();
  p.setDefaultTimeout(30000);
  let attempts = 0,
    fail = false;
  await p.route("**/api/**", (r) => {
    let path = new URL(r.request().url()).pathname;
    if (path === "/api/account/options")
      return r.fulfill({ json: { email: true } });
    if (
      (path === "/api/save" && ++attempts === 1) ||
      (path === "/api/account" && fail)
    )
      return r.fulfill({
        status: 503,
        json: {
          error: "We couldn’t finish that step. Please try again.",
          reference: "MID-123456789abc",
        },
      });
    return r.fulfill({ json: { user: null } });
  });
  await p.goto(base + "/login");
  await p
    .getByRole("button", { name: /Continue with email/ })
    .first()
    .click();
  let input = p.getByLabel("Email address").first();
  await input.fill("test@example.invalid");
  await input.press("Enter");
  await p
    .getByText(/Oh dear/)
    .first()
    .waitFor();
  assert.equal(await input.inputValue(), "test@example.invalid");
  await input.press("Enter");
  await p.getByText("Check your inbox.", { exact: true }).waitFor();
  console.log("Registration failure, email retained, retry passed");
  fail = true;
  await p.goto(base + "/reviews");
  const btn = p.getByRole("button", { name: /Try opening my workspace again/ });
  await btn.waitFor();
  fail = false;
  await btn.click();
  await btn.waitFor({ state: "hidden" });
  console.log("Dashboard recovery passed");

  await p.goto(base + "/access");
  await p.getByText(/Use the complete private link/).waitFor();
  await p.goto(base + "/login");
  await p
    .getByRole("button", { name: /Continue with email/ })
    .first()
    .waitFor();
  await p.evaluate(() => {
    window.dispatchEvent(
      new PromiseRejectionEvent("unhandledrejection", {
        promise: Promise.resolve(),
        reason: new Error("private synthetic detail"),
      }),
    );
  });
  const fallback = p.locator("aside").filter({ hasText: "Oh dear" });
  await fallback.waitFor();
  assert.doesNotMatch(await fallback.innerText(), /private synthetic detail/);
  await fallback.getByRole("button", { name: "Stay on this page" }).click();
  await fallback.waitFor({ state: "hidden" });
  console.log("Incomplete link and unexpected event recovery passed");
} finally {
  await b.close();
}
