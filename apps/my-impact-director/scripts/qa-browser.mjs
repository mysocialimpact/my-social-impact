import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";

// Optional private configuration lives outside source control. Never log bypass tokens.
const config = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], "utf8"))
  : {};
const base = config.url || process.env.QA_BASE_URL;
if (!base) throw new Error("Set QA_BASE_URL to the deployment to verify.");
const bypass = config.bypass || process.env.QA_BYPASS;
const directory = "artifacts/browser";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER || undefined,
  args: ["--no-sandbox"],
  ...(!base.includes("localhost") &&
  !base.includes("127.0.0.1") &&
  process.env.HTTPS_PROXY
    ? { proxy: { server: process.env.HTTPS_PROXY } }
    : {}),
});
const observations = [];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      reducedMotion: "reduce",
      viewport: { width, height: width === 390 ? 844 : 1000 },
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (bypass) {
      const share = new URL(base);
      share.searchParams.set("_vercel_share", bypass);
      await page.goto(share.href, { waitUntil: "domcontentloaded" });
    }
    for (const path of [
      "/",
      "/pwc-impact-reporting",
      "/review",
      "/reviews",
      "/methodology",
      "/services",
      "/services/expert-review",
      "/privacy",
      "/terms",
      "/admin",
      "/feedback",
    ]) {
      const response = await page.goto(new URL(path, base).href, {
        waitUntil: "domcontentloaded",
      });
      assert.equal(response.status(), 200, `${path} loads at ${width}px`);
      assert.match(await page.title(), /My Impact Director/);
      await page.locator("h1").first().waitFor();
      assert.equal(await page.locator("h1").count(), 1);
      if (path === "/") {
        await page.evaluate(async () => {
          for (const img of document.images) {
            img.loading = "eager";
          }
          await Promise.all(
            [...document.images].map((img) => img.decode().catch(() => {})),
          );
        });
        assert.equal(
          await page.evaluate(
            () =>
              [...document.images].filter((img) => img.naturalWidth === 0)
                .length,
          ),
          0,
          "All brand assets load",
        );
      }
      if (path === "/")
        await page.screenshot({
          path: `${directory}/${width}-home.png`,
          fullPage: true,
        });
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll("body *")]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.right > window.innerWidth + 1 || r.left < -1;
          })
          .map((e) => ({
            tag: e.tagName,
            class: e.className,
            text: e.textContent?.slice(0, 70),
            right: e.getBoundingClientRect().right,
          })),
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        `${path} overflows at ${width}px: ${JSON.stringify(overflow.slice(0, 12))}`,
      );
      const accessibility = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      observations.push({
        path,
        width,
        violations: accessibility.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => n.target),
        })),
      });
      if (path === "/" || path === "/review")
        await page.screenshot({
          path: `${directory}/${width}-${path === "/" ? "home" : "review"}.png`,
          fullPage: true,
        });
      if (path === "/" || path === "/review") {
        assert.equal(
          await page.getByLabel("Email address", { exact: true }).count(),
          0,
          "No email gate before upload",
        );
        assert.equal(
          await page.locator('input[type="password"]').count(),
          0,
          "No password gate",
        );
        assert.equal(
          await page.locator('input[type="file"]').count(),
          path === "/review" ? 1 : 0,
          "The homepage leads directly to the anonymous uploader",
        );
      }
      if (path === "/") {
        const feature = page.locator("#first-job + #pwc-scores");
        assert.deepEqual(await feature.locator("h3").allTextContents(), [
          "November 2026",
          "2025",
        ]);
        const cards = feature.locator("a[data-winner]");
        assert.deepEqual(
          await cards.evaluateAll((links) =>
            links.map((link) => [link.hash, link.dataset.winner]),
          ),
          [
            ["#wwf", "true"],
            ["#migrateful", "true"],
            ["#national-trust", "false"],
            ["#tutors", "false"],
            ["#royal-society", "true"],
            ["#breadwinners", "true"],
            ["#macmillan", "false"],
          ],
        );
        assert.equal(
          await page
            .locator('#first-job + #pwc-scores a[href="/pwc-impact-reporting"]')
            .getAttribute("href"),
          "/pwc-impact-reporting",
        );
      }
      if (path === "/pwc-impact-reporting") {
        const rows = page.locator("#results details[id]");
        assert.deepEqual(
          await page.locator("#results section h2").allTextContents(),
          ["November 2026", "2025"],
        );
        const scored = rows.locator("summary meter");
        const published = await scored.count();
        if (published === 12) {
          assert.equal(await rows.locator("div meter").count(), 60);
          assert.equal(
            await rows.getByText("Open web evidence", { exact: false }).count(),
            2,
          );
        }
        if (published > 0) {
          assert.ok(
            await page
              .getByText(published + " of 12 scores published")
              .isVisible(),
          );
          const first = rows
            .filter({ has: page.locator("summary meter") })
            .first();
          await first.locator("summary").click();
          assert.ok(await first.locator("h3").isVisible());
          await first.locator("summary").click();
        }
        await page.getByText("Filter reports", { exact: true }).click();
        assert.equal(await rows.count(), 12);
        await page.getByRole("button", { name: "2025", exact: true }).click();
        await page.getByLabel("Organisation type").selectOption("Charity");
        assert.equal(await rows.count(), 3);
        const search = page.getByLabel("Search organisations");
        await search.fill("royal");
        assert.equal(await rows.count(), 1);
        await rows.locator("summary").press("Enter");
        assert.ok(
          await rows.getByText("Confirmed award submission.").isVisible(),
        );
        assert.match(
          await rows.getByText("Open report").getAttribute("href"),
          /royalsociety\.org/,
        );
        await search.fill("no matching organisation");
        assert.equal(await rows.count(), 0);
        await page.getByRole("button", { name: "Clear filters" }).click();
        assert.equal(await rows.count(), 12);
      }
      if (width === 390 && path === "/") {
        await page.getByRole("button", { name: "Menu", exact: true }).click();
        assert.equal(
          await page.locator(".menu-toggle").getAttribute("aria-expanded"),
          "true",
        );
        await page.keyboard.press("Escape");
        assert.equal(
          await page.locator(".menu-toggle").getAttribute("aria-expanded"),
          "false",
        );
      }
    }
    assert.deepEqual(errors, [], `no uncaught browser errors at ${width}px`);
    await context.close();
  }
} finally {
  await writeFile(
    `${directory}/report.json`,
    JSON.stringify(observations, null, 2),
  );
  await browser.close();
}
console.log(JSON.stringify(observations, null, 2));
assert.equal(
  observations.flatMap((o) => o.violations).length,
  0,
  "Resolve accessibility violations before release.",
);
