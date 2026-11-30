import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const base = process.env.QA_BASE_URL || "http://localhost:3000";
const dir = process.env.QA_SCREENSHOTS;
if (dir) await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER,
  args: ["--no-sandbox"],
  ...(base.startsWith("https") && process.env.HTTPS_PROXY
    ? { proxy: { server: process.env.HTTPS_PROXY } }
    : {}),
});
const reportId = "00000000-0000-4000-8000-000000000001";
function sampleReport(framework) {
  return {
    framework,
    version: "2.1.0",
    context: {
      organisation: "Example organisation",
      title: "Annual impact report",
      reportingPeriod: "2025",
    },
    claims: [],
    limitations: [],
    actions: {
      summary: "An illustrative assessment for layout testing.",
      strengths: ["Clear reporting period."],
      opportunities: ["Provide outcome evidence."],
      actions: [],
    },
    scores: {
      [framework]: {
        overall: 65,
        provisional: false,
        coverage: 0,
        principles: [],
      },
    },
  };
}
try {
  for (const width of [1366, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 640 : 844 },
      reducedMotion: "reduce",
    });
    const nav = page.getByRole("navigation", { name: "On this page" });
    await page.goto(base + "/#our-intelligence");
    const activeLink = nav.locator('[aria-current="location"]');
    await expect(activeLink).toHaveText("Intelligence");
    const jump = async (label, id) => {
      if (width > 860)
        await nav.getByRole("link", { name: label, exact: true }).click();
      else await nav.getByRole("combobox").selectOption(id);
      await expect(activeLink).toHaveText(label);
      await expect
        .poll(async () => {
          const a = await nav.boundingBox(),
            b = await page.locator("#" + id).boundingBox();
          return b.y >= a.y + a.height - 2 && b.y < a.y + a.height + 45;
        })
        .toBe(true);
    };
    await jump("Pricing", "intelligence");
    await page.locator("#first-job").evaluate((e) => e.scrollIntoView());
    await expect(activeLink).toHaveText("Free review");
    await page.goto(base + "/about#contact");
    await expect(activeLink).toHaveText("Contact");
    assert.equal(
      await nav.getByText("Free review", { exact: true }).count(),
      0,
    );
    for (const url of [
      "/pricing",
      "/services/digitisation",
      "/methodology",
      "/feedback",
      "/login",
    ]) {
      await page.goto(base + url);
      await page.evaluate(() => document.fonts.ready);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        url + " overflow",
      );
      if (dir && width !== 320)
        await page.screenshot({
          path: dir + "/" + width + url.replaceAll("/", "-") + ".png",
          fullPage: true,
        });
    }
    await page.route("**/api/account", (route) =>
      route.fulfill({
        json: {
          user: {
            id: "qa",
            email: "reader@example.org",
            name: "Reader",
            emailVerified: true,
            passwordAccount: true,
          },
        },
      }),
    );
    await page.route("**/api/workspace", (route) =>
      route.fulfill({
        json: {
          workspace: {
            id: reportId,
            root_id: reportId,
            title: "Illustrative annual report",
            organisation: "Example organisation",
            assessments: [],
          },
        },
      }),
    );
    await page.route("**/api/reviews", (route) =>
      route.fulfill({ json: { workspaces: [], reviews: [] } }),
    );
    await page.goto(base + "/account");
    await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
    await expect(page.locator(".workspace-tracker")).toBeVisible();
    await jump("Review upgrades", "review-upgrades");
    const indexBox = await nav.boundingBox(),
      tracker = await page.locator(".global-workspace").boundingBox();
    assert.ok(
      indexBox.y >= tracker.y + tracker.height - 1,
      "sticky layers overlap",
    );
    if (width < 700) {
      const disclosure = page.getByRole("button", { name: "Review status" });
      await expect(disclosure).toHaveAttribute("aria-expanded", "false");
      assert.ok(
        indexBox.y + indexBox.height < 185,
        "mobile sticky chrome is too tall",
      );
      await disclosure.click();
      await expect(page.locator(".workspace-assessments")).toBeVisible();
      await disclosure.click();
      await expect(page.locator(".workspace-assessments")).toBeHidden();
    }
    if (dir)
      await page.screenshot({ path: dir + "/" + width + "-tracker.png" });
    await page.goto(base + "/reviews");
    await expect(page.locator("#saved-reports")).toBeVisible();
    for (const framework of ["claims", "excellence", "report"]) {
      const token = "illustrative-" + framework;
      await page.route("**/api/shared-review", (route) => {
        assert.equal(route.request().postDataJSON().token, token);
        return route.fulfill({ json: { report: sampleReport(framework) } });
      });
      await page.goto(base + "/shared#" + token);
      await expect(page.locator(".publication .page-hero")).toBeVisible();
      await page
        .locator(".report-introduction-brand img")
        .first()
        .evaluate((el) => el.decode());
      if (dir && width === 1366)
        await page.screenshot({
          path: dir + "/" + framework + "-report.png",
          fullPage: true,
        });
      if (width > 860)
        await nav
          .getByRole("button", { name: "Priorities", exact: true })
          .click();
      else await nav.getByRole("combobox").selectOption("priorities");
      await expect(activeLink).toHaveText("Priorities");
      assert.equal(new URL(page.url()).hash, "#" + token);
      await page.reload();
      await expect(page.locator(".publication")).toBeVisible();
      await page.unroute("**/api/shared-review");
      await page.goto(base + "/login");
    }
    await page.close();
    console.log(
      "Passed page navigation, sticky tracker and all three shared reports at",
      width,
    );
  }
} finally {
  await browser.close();
}
