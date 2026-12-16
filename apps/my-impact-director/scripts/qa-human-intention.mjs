import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const baseURL = process.env.QA_BASE_URL || "http://localhost:3000";
const scene = "/games/artworks/human-intention";
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER,
  args: ["--enable-unsafe-swiftshader"],
});

try {
  for (const [width, height] of [
    [320, 640],
    [375, 667],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    const context = await browser.newContext({
      baseURL,
      viewport: { width, height },
      hasTouch: width <= 768,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const start = page.locator('#introduction a[href="/get-started"]');
    const dock = page.locator('nav[aria-label="Get started"]');
    await expect(dock.locator("a")).toHaveCount(3);
    await expect(start).toBeVisible();
    const box = await start.boundingBox();
    expect(box.y + box.height).toBeLessThan((await dock.boundingBox()).y);
    await expect(page.locator("#introduction canvas")).toBeHidden();
    await expect(page.locator("#platform :is(a,button)")).toHaveCount(0);
    await expect(page.locator("#platform h3")).toHaveCount(2);
    const links = page.locator("#audiences a");
    expect(
      await links.evaluateAll((nodes) =>
        nodes.map((n) => n.getAttribute("href")),
      ),
    ).toEqual([
      "/for-funders",
      "/impact-report-reviews#upload",
      "/for-b-corps",
      "/social-impact-claims-code",
      "/ongoing-impact-support",
    ]);
    await expect(
      page.locator("#review-example [role=group] button"),
    ).toHaveCount(3);
    await expect(page.locator("#put-it-to-work a")).toHaveCount(3);
    await expect(
      page.locator('#put-it-to-work img[alt="Dr Chris Arnold"]'),
    ).toHaveCount(1);
    await expect(
      page.locator('#put-it-to-work img[alt="Purpose Works"]'),
    ).toHaveCount(1);
    if ([390, 1440].includes(width)) {
      await links.first().focus();
      const strands = page.locator("#audiences svg g");
      for (let i = 0; i < 5; i++) {
        if (i) await page.keyboard.press("Tab");
        await expect(links.nth(i)).toBeFocused();
        await expect(strands.nth(i)).toHaveCSS("opacity", "1");
      }
      expect(
        await page
          .locator("#audiences")
          .evaluate((el) => el.getAnimations({ subtree: true }).length),
      ).toBe(0);
      const audit = await new AxeBuilder({ page })
        .include("#introduction")
        .include("#platform")
        .include("#audiences")
        .include("#put-it-to-work")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      ).toEqual([]);
      await page.locator("#put-it-to-work").scrollIntoViewIfNeeded();
      await page.evaluate(() =>
        Promise.all(
          [
            ...document.querySelectorAll(
              "#introduction img,#put-it-to-work img,#audiences img",
            ),
          ].map((img) => img.decode()),
        ),
      );
    }
    expect(errors).toEqual([]);
    console.log("Passed homepage", width, height);
    await context.close();
  }

  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1280, height: 800 },
  });
  await page.goto("/games#digital-artworks");
  const entry = page.locator('[data-artwork="human-intention"]');
  await expect(entry).toHaveAttribute("href", scene);
  const opened = page.waitForEvent("popup");
  await entry.click();
  const art = await opened;
  await art.waitForLoadState();
  await expect(
    art.locator(
      "header:visible, footer:visible, nav:visible, #public-feedback:visible",
    ),
  ).toHaveCount(0);
  await expect(art.locator("canvas")).toBeVisible();
  const pause = art.getByRole("button", { name: "Pause artwork" });
  await pause.focus();
  await pause.press("ArrowRight");
  await pause.press("Space");
  await expect(art.getByRole("button", { name: "Play artwork" })).toBeVisible();
  const frozen = await art.screenshot({ animations: "disabled" });
  await art.waitForTimeout(200);
  expect(frozen.equals(await art.screenshot({ animations: "disabled" }))).toBe(
    true,
  );
  await art.keyboard.press("Space");
  await art.mouse.move(765, 135);
  await art.waitForTimeout(500);
  await pause.focus();
  await pause.press("Space");
  expect(frozen.equals(await art.screenshot({ animations: "disabled" }))).toBe(
    false,
  );
  await art.emulateMedia({ reducedMotion: "reduce" });
  await expect(art.locator("canvas")).toBeHidden();
  await expect(art.locator('[src*="weave.webp"]')).toBeVisible();
  await art.emulateMedia({ reducedMotion: "no-preference" });
  await expect(pause).toBeVisible();
  console.log("Passed gallery, motion, pause, resume and live reduced motion");
  await art.close();
  for (const javaScriptEnabled of [true, false]) {
    const fallback = await browser.newPage({ baseURL, javaScriptEnabled });
    if (javaScriptEnabled)
      await fallback.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
          return kind === "webgl2"
            ? null
            : getContext.call(this, kind, ...options);
        };
      });
    await fallback.goto("/");
    await expect(fallback.locator("#introduction canvas")).toBeHidden();
    await expect(
      fallback.locator('#introduction img[src*="weave.webp"]'),
    ).toBeVisible();
    await expect(fallback.locator("#introduction button")).toHaveCount(0);
    await expect(fallback.locator("#audiences a")).toHaveCount(5);
    await fallback.close();
  }
  console.log("Passed browser fallbacks");
} finally {
  await browser.close();
}
