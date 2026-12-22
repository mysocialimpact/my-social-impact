import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const base = process.env.QA_BASE_URL || "http://localhost:3000";
const directory = process.env.QA_OUTPUT || "artifacts/report-services";
await mkdir(directory, { recursive: true });
const id = "00000000-0000-4000-8000-000000000001";
const address = "marcus@mysocialimpact.org";
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER || undefined,
});
const routes = [
  ["/", 1],
  ["/review", 1],
  ["/impact-report-reviews", 3],
  ["/impact-report-reviews?audience=charities", 3],
  ["/great-british-impact-challenge", 2],
  ["/great-african-impact-challenge", 2],
  ["/for-b-corps", 1],
  ["/pricing", 2],
  ["/impact-design-review", 2],
  ["/services/digitisation", 1],
  ["/services/preparation", 1],
  ["/services/improvement", 1],
  ["/reviews", 1],
  ["/reviews/" + id, 1],
];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      permissions: ["clipboard-read", "clipboard-write"],
      viewport: { width, height: 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", (err) => console.warn(err.message));
    for (const [path, count] of routes) {
      const name =
        directory +
        "/" +
        width +
        "-" +
        (path.slice(1).replaceAll(/[^a-z-]/g, "_") || "home");
      const privatePage = path.startsWith("/reviews");
      await page.unroute("**/api/**");
      await page.route("**/api/**", (route) => {
        const url = new URL(route.request().url());
        if (route.request().method() !== "GET")
          return route.fulfill({ json: {} });
        if (!privatePage) return route.continue();
        const sample = {
          id,
          root_id: id,
          title: "Sample impact report",
          organisation: "Example",
          status: "complete",
          created_at: "2026-01-01",
          assessments: [],
        };
        if (url.pathname === "/api/account")
          return route.fulfill({
            json: {
              user: {
                id,
                email: "sample@example.org",
                name: "Sample",
                emailVerified: true,
              },
            },
          });
        if (url.pathname === "/api/library")
          return route.fulfill({ json: { rows: [sample], hasNext: false } });
        if (url.pathname === "/api/reviews/" + id)
          return route.fulfill({
            json: {
              ...sample,
              framework: "claims",
              preview: {
                note: "Sample results",
                rating: { percent: 75, label: "Good" },
                areas: [],
              },
            },
          });
        return route.fulfill({
          status: 503,
          json: { error: "Offline fixture" },
        });
      });
      try {
        const response = await page.goto(base + path, {
          waitUntil: "domcontentloaded",
          timeout: 45000,
        });
        assert.equal(response.status(), 200);
        const copies = page.getByRole("button", {
          name: "Copy email",
          exact: true,
        });
        await copies.first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await copies.count(), count);
        const links = await page
          .locator('a[href^="mailto:marcus@"][href*="&body="]')
          .evaluateAll((items) => items.map((i) => i.href));
        assert.ok(links.length >= count * 2);
        if (
          path === "/" ||
          path === "/review" ||
          path.includes("impact-challenge") ||
          path.includes("impact-report-reviews")
        ) {
          const note = page
            .locator("aside")
            .filter({ hasText: "Don’t have an impact report yet?" })
            .last();
          assert.match(await note.innerText(), /from £1,000/);
          assert.match(
            await note
              .getByRole("link", { name: /Talk to Marcus/ })
              .getAttribute("href"),
            /Create%20my%20next/,
          );
        }
        for (const link of links) {
          const url = new URL(link);
          assert.equal(url.pathname, address);
          assert.match(
            url.searchParams.get("subject"),
            /^My Impact Director — /,
          );
          assert.match(url.searchParams.get("body"), /^Hi Marcus,/);
          assert.ok(!link.includes(id));
        }
        if (privatePage || path === "/for-b-corps") {
          assert.equal(new Set(links).size, 4);
          if (path === "/reviews")
            await page.getByText("Sample impact report").first().waitFor();
        }
        const buttons = await copies.all();
        for (const [i, b] of buttons.reverse().entries()) {
          await b.evaluate((el) =>
            el.scrollIntoView({ block: "center", behavior: "instant" }),
          );
          await page.waitForTimeout(180);
          await page.screenshot({ path: name + "-" + i + ".jpg", quality: 75 });
          await page.evaluate(() => navigator.clipboard.writeText(""));
          await b.click();
          await page.waitForFunction(
            (addr) => navigator.clipboard.readText().then((t) => t === addr),
            address,
          );
        }
        if (
          path.includes("impact-report-reviews") ||
          path === "/services/digitisation"
        ) {
          const figure = page
            .locator("figure")
            .filter({ hasText: "Digitisation demo" });
          await figure.getByRole("button", { name: "Corporate" }).click();
          await figure.locator("[aria-live]").getByText("48%").waitFor();
          await figure.screenshot({ path: name + "-demo.jpg" });
          await figure.getByRole("button", { name: "Public" }).click();
          await figure.locator("[aria-live]").getByText("18%").waitFor();
        }
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth + 1,
          ),
          "horizontal overflow",
        );
        console.log("PASS", width, path, links.length);
      } catch (e) {
        console.error("FAIL", width, path, e.message.slice(0, 280));
        await page.screenshot({ path: name + "-error.jpg" }).catch(() => {});
        process.exitCode = 1;
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
