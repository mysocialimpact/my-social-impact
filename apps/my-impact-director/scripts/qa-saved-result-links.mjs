// Exercise the real review routes with synthetic, browser-local API responses.
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const base = process.argv[2] || "http://localhost:3194";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const id = "bbbbbbbb-1111-4444-aaaa-000000000001";
const path = "/reviews/" + id;
const link = path + "?results=1&from=library";

async function check(width, framework) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let state = "complete",
    denied = false,
    limited = false,
    paid = true;
  const writes = [];
  const score = { excellence: 71, claims: 62, report: 53 }[framework];
  const result = {
    version: "1.0-snapshot-v1-fixture",
    framework,
    displayOverall: score,
    scores: {
      [framework]: { overall: score, provisional: false, principles: [] },
    },
    context: { organisation: "Test organisation", title: "Fixture report" },
    actions: {
      summary: "Saved fixture finding.",
      actions: [],
      strengths: [],
      opportunities: [],
    },
    claims: [],
  };
  const a = {
    id,
    framework,
    status: "complete",
    has_result: true,
    score,
    viewed: true,
  };
  const w = {
    id,
    root_id: id,
    organisation: "Test organisation",
    title: "Fixture report",
    created_at: "2026-11-01",
    updated_at: "2026-11-02",
    full: true,
    commercial_model: "snapshot_v1",
    free_perspective: framework,
    assessments: [a],
    paid_assessments: [
      {
        orderId: "fixture-order",
        reviewId: id,
        framework,
        tier: "ultimate",
        generation: "reviewing",
        completedSections: 1,
      },
    ],
  };
  await ctx.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      p = url.pathname;
    const body = req.postData() ? req.postDataJSON() : null;
    if (!["GET", "HEAD"].includes(req.method())) writes.push({ p, body });
    let json = {};
    if (p === "/api/progress") json = { kind: "disabled" };
    if (p === "/api/account")
      json = {
        user: {
          id: denied ? "other" : "owner",
          founder: !limited,
          emailVerified: !limited,
          anonymous: limited,
          name: "Fixture owner",
        },
      };
    if (p === "/api/workspace") json = { workspace: denied ? null : w };
    if (p === "/api/library")
      json = url.searchParams.has("review") ? { workspace: w } : { rows: [w] };
    if (p === "/api/assessment-checkout/status")
      json = {
        level: paid ? "ultimate" : "everyday",
        reports: [],
        founder: true,
        bundle: true,
      };
    if (p === "/api/save") json = { emailEnabled: false };
    if (p === "/api" + path && !body) {
      if (denied)
        return route.fulfill({
          status: 404,
          json: { error: "This review is unavailable in this browser." },
        });
      json = {
        ...w,
        id,
        framework,
        status: state === "missing" ? "complete" : state,
        stage: 5,
        siblings: [a],
        understanding_ready: true,
        version: result.version,
        result: state === "complete" && !limited ? result : null,
        preview: limited
          ? { areas: [], strengths: [], note: "Permitted preview only." }
          : null,
        full: !limited,
      };
    }
    return route.fulfill({ json });
  });
  async function verifySaved() {
    await expect(page.locator("#assessment-scores:visible")).toContainText(
      "Saved fixture finding.",
    );
    await expect(page.locator(".snapshot-grade")).toContainText(String(score));
    await expect(page.locator(".learning-deck")).toHaveCount(0);
    if (paid)
      await expect(
        page.locator(".snapshot-purchased #assessment-scores"),
      ).toBeVisible();
  }
  try {
    await page.goto(base + "/reviews");
    await page.getByRole("button", { name: /Fixture report/ }).click();
    await page
      .getByRole("link", { name: "View results →", exact: true })
      .click();
    await verifySaved();
    await page.goto(base + link);
    await verifySaved();
    await page.reload();
    await verifySaved();
    for (const requested of [false, true]) {
      state = "running";
      await page.goto(base + (requested ? link : path));
      await expect(page.locator(".learning-deck")).toBeVisible();
      state = "complete";
      await page.evaluate(() =>
        window.dispatchEvent(new Event("mid-review-refresh")),
      );
      if (!requested)
        await page.getByRole("button", { name: /View results/ }).click();
      await verifySaved();
      assert.equal(new URL(page.url()).searchParams.get("results"), "1");
    }
    paid = false;
    await page.reload();
    await verifySaved();
    state = "missing";
    await page.reload();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "saved result is unavailable" }),
    ).toBeVisible();
    await expect(page.locator(".learning-deck")).toHaveCount(0);
    state = "complete";
    limited = true;
    await page.reload();
    await expect(page.getByText("Permitted preview only.")).toBeVisible();
    await expect(page.getByText("Saved fixture finding.")).toHaveCount(0);
    limited = false;
    denied = true;
    await page.reload();
    await expect(
      page.getByText("This review is unavailable in this browser."),
    ).toBeVisible();
    await expect(page.locator(".snapshot-reader")).toHaveCount(0);
    assert.deepEqual(errors, []);
    assert.deepEqual(
      writes.filter(
        ({ p, body }) =>
          !(p === "/api" + path && body?.action === "snapshot") &&
          !(
            p === "/api/assessment-checkout/status" &&
            body.review === id &&
            !body.action
          ) &&
          p !== "/api/assessment-checkout/engagement" &&
          p !== "/api/engagement" &&
          !(p === "/api/service-intents" && body?.kind === "visit") &&
          !(p === "/api/workspace" && (body === null || body?.review === id)),
      ),
      [],
    );
    console.log(
      width,
      framework,
      "library, header, deep link, reload, completion, missing, preview, denied passed",
    );
  } catch (error) {
    console.error({
      errors,
      location: page.url(),
      headings: await page.locator("h1").allTextContents(),
    });
    throw error;
  } finally {
    await ctx.close();
  }
}
try {
  for (const width of [1366, 390])
    for (const framework of ["excellence", "claims", "report"])
      await check(width, framework);
} finally {
  await browser.close();
}
