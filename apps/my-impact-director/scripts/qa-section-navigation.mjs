import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const base = process.env.QA_BASE_URL || "http://localhost:3000";
const dir = process.env.QA_SCREENSHOTS;
if (dir) await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER,
  args: ["--no-sandbox", "--disable-webgl"],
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
  for (const width of [390, 320, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 640 : 844 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(45000);
    const header = page.locator("header.campaign-header");
    const menu = header.locator(".menu-toggle");
    const sections = header.locator("#vision-nav");
    const activeLink = sections.locator('[aria-current="location"]');
    const belowHeader = async (id) => {
      await expect
        .poll(() =>
          page.evaluate((id) => {
            const bar = document
              .querySelector(".campaign-header")
              .getBoundingClientRect();
            const gap =
              document.getElementById(id).getBoundingClientRect().top -
              bar.bottom;
            return Math.abs(bar.top) < 1 && gap >= -1 && gap < 30;
          }, id),
        )
        .toBe(true);
    };
    await page.route("**/api/service-intents", (route) =>
      route.fulfill({ json: { recorded: "test" } }),
    );
    const ready = async () => {
      await page.waitForFunction(() =>
        document.documentElement.style.getPropertyValue("--header-height"),
      );
      await page.evaluate(() => document.fonts.ready);
    };
    await page.goto(base + "/");
    await ready();
    await expect(
      page.locator(".chapter-index, #desktop-chapter-menu, header select"),
    ).toHaveCount(0);
    await expect(header.locator('#main-nav a[href="/"]')).toHaveAttribute(
      "aria-current",
      "page",
    );
    const future = header.locator(".header-future:visible");
    if (width < 1200) {
      await menu.click();
      await expect(header.locator("#main-nav")).toBeVisible();
      await expect(header.locator('a[href="/impact"]:visible')).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
    } else {
      await expect(
        header.locator('.header-frameworks a[href="/impact"]'),
      ).toBeVisible();
      await expect(header.locator('#main-nav a[href="/impact"]')).toBeHidden();
    }
    await future.click();
    await expect(future).toHaveAttribute("aria-current", "page");
    await expect(activeLink).toHaveAttribute("href", "#opening");
    if (width < 600) {
      await sections
        .getByRole("button", { name: "Show later sections" })
        .click();
      await expect(
        sections.getByRole("button", { name: "Show earlier sections" }),
      ).toBeVisible();
    }
    for (const id of ["dashboard", "methods", "report"]) {
      await sections.locator('a[href="#' + id + '"]').click();
      await expect(activeLink).toHaveAttribute("href", "#" + id);
      await belowHeader(id);
    }
    await page.goBack();
    await expect(activeLink).toHaveAttribute("href", "#methods");
    for (const id of ["brief", "context", "purpose", "opening"]) {
      await page.locator("#" + id).evaluate((e) => e.scrollIntoView());
      await expect(activeLink).toHaveAttribute("href", "#" + id);
      await belowHeader(id);
      await expect(activeLink).toBeInViewport({ ratio: 0.98 });
    }
    await page.goto(base + "/beyond-the-report#dashboard");
    await belowHeader("dashboard");
    await expect(activeLink).toHaveAttribute("href", "#dashboard");
    if (width < 1200) await menu.click();
    await header.locator('#main-nav a[href="/about#contact"]').click();
    await page.waitForURL("**/about#contact");
    await ready();
    await belowHeader("contact");
    await expect(header.locator("#main-nav a[aria-current]")).toHaveText(
      "Contact",
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(header.locator("#main-nav a[aria-current]")).toHaveText(
      "About Us",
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
    await expect(page.locator(".workspace-tracker")).toHaveCount(0);
    await page.locator("#review-upgrades").evaluate((e) => e.scrollIntoView());
    await page.goto(base + "/reviews");
    await expect(page.locator(".workspace-tracker")).toBeVisible();
    const headerBox = await header.boundingBox(),
      tracker = await page.locator(".global-workspace").boundingBox();
    assert.ok(
      tracker.y >= headerBox.y + headerBox.height - 1,
      "sticky layers overlap",
    );
    if (width < 700) {
      const disclosure = page.getByRole("button", { name: "Review status" });
      await expect(disclosure).toHaveAttribute("aria-expanded", "false");
      assert.ok(
        tracker.y + tracker.height < 185,
        "mobile sticky chrome is too tall",
      );
      await disclosure.click();
      await expect(page.locator(".workspace-assessments")).toBeVisible();
      await disclosure.click();
      await expect(page.locator(".workspace-assessments")).toBeHidden();
    }
    if (dir)
      await page.screenshot({ path: dir + "/" + width + "-tracker.png" });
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
      await page
        .getByRole("navigation", { name: "Report contents" })
        .getByRole("link", { name: "Priorities" })
        .click();
      await expect(page.locator("#priorities")).toBeInViewport();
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
