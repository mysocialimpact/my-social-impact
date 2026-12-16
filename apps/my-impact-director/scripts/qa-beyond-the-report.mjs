import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";

const baseURL = process.env.QA_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER || undefined,
});
try {
  for (const width of [1440, 375]) {
    const mobile = width < 600;
    const context = await browser.newContext({
      baseURL,
      viewport: { width, height: mobile ? 812 : 900 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const btn = (name) => page.getByRole("button", { name });
    const link = (name) => page.getByRole("link", { name });
    const hit = async (el) => {
      if (!mobile) return el.click();
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(380);
      await el.tap();
    };
    const dashboard = page.locator("#dashboard");
    const brief = page.locator("#context");
    assert.equal((await page.goto("/beyond-the-report")).status(), 200);
    await expect(page.locator("h1")).toContainText("HUMAN-LED.");
    await expect(btn("Play motion")).toBeVisible();
    await btn("Rotate portrait right").press("Enter");
    await btn("Drag to rotate. Reset portrait").press("Enter");
    await hit(link("Explore the vision"));
    await page.waitForURL("**/beyond-the-report#purpose");
    await hit(btn("Measure."));
    await expect(brief).toContainText("How will we know");
    await page
      .getByRole("slider", { name: "Scope of AI role" })
      .press("ArrowRight");
    await expect(brief).toContainText("Keep decisions moving");
    await hit(page.getByRole("switch"));
    await expect(dashboard).toContainText("Team review");
    await hit(page.getByRole("switch"));
    const source = brief
      .getByRole("button", { name: /People’s voices/ })
      .first();
    await expect(source).toHaveAttribute("aria-pressed", "false");
    const jack = source;
    await jack.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const start = await jack.boundingBox();
    const end = await brief.locator("[data-over]").boundingBox();
    const x = start.x + start.width / 2,
      y = start.y + start.height / 2;
    const dx = end.x + end.width / 2,
      dy = end.y + end.height / 2;
    if (mobile) {
      const session = await context.newCDPSession(page);
      function dispatch(type, x, y) {
        return session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x, y }],
        });
      }
      await dispatch("touchStart", x, y);
      for (let i = 1; i <= 10; i++)
        await dispatch(
          "touchMove",
          x + ((dx - x) * i) / 10,
          y + ((dy - y) * i) / 10,
        );
      await dispatch("touchEnd");
      await session.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(dx, dy, { steps: 10 });
      await page.mouse.up();
    }
    await expect(source).toHaveAttribute("aria-pressed", "true");
    await expect(brief).toContainText("dissenting voices");
    await hit(brief.getByRole("button", { name: "Equitable reach" }));
    await hit(link("Take this role"));
    await expect(dashboard).toContainText("Who are we still failing");
    const month = page.getByRole("slider", { name: "Review month" });
    await month.press("ArrowLeft");
    await expect(month).toHaveValue("10");
    await hit(btn("Test a different route"));
    await expect(dashboard).toContainText("Head of delivery");
    await hit(btn("Mark reviewed"));
    await expect(btn("Reviewed").last()).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await hit(dashboard.getByRole("button", { name: "Lasting outcomes" }));
    await hit(btn("Extend the follow-up"));
    await expect(dashboard).toContainText("Action log · 1 open");
    await hit(btn("Reopen decision"));
    await expect(dashboard).toContainText("Action log · 0 open");
    await hit(link("Edit inputs"));
    await hit(btn("Combine all sources"));
    await expect(dashboard).toContainText("Last review");
    await hit(btn("Clear sources"));
    await expect(dashboard).toContainText("No evidence shared");
    await hit(btn("Connect sample evidence"));
    await expect(brief).toContainText("check the evidence behind a claim");
    await btn("Turn the dial").press("ArrowRight");
    await expect(dashboard).toContainText("Management");
    await hit(btn("Dr Chris Arnold"));
    await expect(dashboard).toContainText("Whose perspective");
    await page.locator("#invitation input").fill("Example Trust");
    const download = page.waitForEvent("download");
    await hit(btn("Download your brief"));
    const artifact = await download;
    const body = await (
      await import("node:fs/promises")
    ).readFile(await artifact.path(), "utf8");
    for (const word of [
      "Example Trust",
      "Whose perspective",
      "Social Impact Excellence",
      "Test a different route",
      "How will we know",
    ])
      assert.ok(body.includes(word), word);
    await hit(btn("Reset demo"));
    await expect(dashboard).toContainText("Dec");
    await expect(dashboard).not.toContainText("Head of delivery");
    await expect(brief.locator("[data-over]")).toContainText("2/4");
    for (const w of mobile
      ? [320, 375, 430]
      : [768, 820, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 850 });
      const clipped = await page.locator("article#opening").evaluate((el) =>
        [...el.querySelectorAll("button,h1,h2,h3,a,p,dd,dt")]
          .filter((n) => {
            const r = n.getBoundingClientRect();
            return (
              r.left < 0 ||
              r.right > innerWidth ||
              [...n.childNodes].some((t) => {
                if (t.nodeType !== 3) return false;
                const range = document.createRange();
                range.selectNodeContents(t);
                return [...range.getClientRects()].some(
                  (rect) => rect.left < 0 || rect.right > innerWidth,
                );
              })
            );
          })
          .map((n) => n.innerText),
      );
      assert.deepEqual(clipped, [], w + "px");
    }
    await page.setViewportSize({ width, height: 850 });
    const { violations } = await new AxeBuilder({ page })
      .include("#opening")
      .include("header.campaign-header")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    assert.deepEqual(
      violations.map((v) => [
        v.id,
        v.nodes.map((n) => [n.target, n.failureSummary]),
      ]),
      [],
    );
    if (mobile) {
      await expect(page.locator("#vision-nav")).toBeVisible();
      await hit(page.locator("#vision-nav").getByText("Dashboard"));
      await page.waitForURL("**/beyond-the-report#dashboard");
      await page.goBack();
      await page.waitForURL("**/beyond-the-report#context");
    }
    for (const [name, url, target] of [
      ["Talk to Marcus", "/about#contact", "#contact"],
      ["Review my report for free", "/review", "h1"],
      ["Ongoing human support", "/services/human-director", "h1"],
    ]) {
      const a = link(name).first();
      await expect(a).toHaveAttribute("href", url);
      await hit(a);
      await page.waitForURL("**" + url);
      await expect(page.locator(target).first()).toBeVisible();
      await page.goBack();
      await page.waitForSelector("#opening");
    }
    assert.deepEqual(errors, []);
    console.log(width + "px passed");
    await context.close();
  }
} finally {
  await browser.close();
}
