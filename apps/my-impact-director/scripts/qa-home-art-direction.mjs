import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER,
  args: ["--no-sandbox"],
});
const base = process.env.QA_BASE_URL || "http://localhost:3000";

try {
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width <= 768,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    // Exercise the browser experience without recording votes or feedback on a live site.
    await page.route("**/api/arcade", (route) =>
      route.fulfill({ json: { played: false, scores: null } }),
    );
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".chapter-index")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const sectionNav = page.getByRole("navigation", { name: "On this page" });
    const mobileJump = sectionNav.getByRole("combobox");
    if (await mobileJump.isVisible())
      await mobileJump.selectOption("play-arcade");
    else
      await sectionNav
        .getByRole("link", { name: "Arcade", exact: true })
        .click();
    await expect(page).toHaveURL(/#play-arcade$/);
    await expect(page.locator(".meet-proposition a.button")).toHaveAttribute(
      "href",
      "/review",
    );
    await expect(page.locator(".preview-grid a.button")).toHaveAttribute(
      "href",
      "/pricing",
    );
    const stage = page.locator('#play-arcade [class*="stage"]');
    const box = await stage.boundingBox();
    expect(box.width / box.height).toBeCloseTo(1.25, 2);
    const arcade = page.locator("#play-arcade");
    await expect(arcade.locator('a[href="/games"]')).toBeVisible();
    const guide = arcade.locator("summary").filter({ hasText: "How to play" });
    await guide.click();
    await expect(arcade.getByText("Keyboard", { exact: true })).toBeVisible();
    await guide.click();
    await arcade.getByRole("button", { name: "Expand", exact: true }).click();
    await expect(arcade.locator("dialog:modal")).toBeVisible();
    await arcade.getByRole("button", { name: /^Play RIPPLE/ }).click();
    const frame = page.frameLocator("#play-arcade iframe");
    await expect(frame.locator("canvas")).toBeVisible();
    await expect(arcade.getByText("Connecting to game…")).toHaveCount(0);
    const innerOverflow = await frame
      .locator("html")
      .evaluate((el) => [
        el.scrollWidth - el.clientWidth,
        el.scrollHeight - el.clientHeight,
      ]);
    expect(Math.max(...innerOverflow)).toBeLessThanOrEqual(1);
    if (width <= 768) await frame.locator("canvas").tap();
    else await page.keyboard.press("Space");
    await arcade.getByRole("button", { name: "Pause game" }).click();
    await arcade.getByRole("button", { name: "Resume game" }).click();
    await expect(arcade.getByText("Connecting to game…")).toHaveCount(0);
    await arcade.getByRole("button", { name: "Close", exact: true }).click();
    await page.locator(".signature-footer").scrollIntoViewIfNeeded();
    await expect(arcade.locator("iframe")).toBeHidden();
    const feedback = page.locator("#public-feedback");
    const send = feedback.getByRole("button", { name: "Send feedback" });
    await expect(send).toBeDisabled();
    await feedback.locator(".listening-stars label").nth(3).hover();
    await expect(feedback.locator('label[data-filled="true"]')).toHaveCount(4);
    await feedback.getByRole("radio", { name: "3 stars" }).check();
    await page.keyboard.press("ArrowRight");
    await expect(
      feedback.getByRole("radio", { name: "4 stars" }),
    ).toBeChecked();
    if (width !== 320) {
      await feedback.getByRole("button", { name: "Clear" }).click();
      await expect(send).toBeDisabled();
      await feedback.getByLabel("Your thoughts").fill("Homepage browser check");
    }
    const reply = feedback.getByRole("checkbox");
    await reply.check();
    await expect(feedback.getByLabel("Email for a reply")).toHaveJSProperty(
      "required",
      true,
    );
    await feedback.getByLabel("Email for a reply").fill("homepage@example.org");
    if (width !== 390) await reply.uncheck();
    await page.route("**/api/visitor", (route) =>
      route.fulfill({ json: { ok: true } }),
    );
    let firstBody, release;
    const pending = new Promise((resolve) => (release = resolve));
    await page.route("**/api/feedback", async (route) => {
      const body = route.request().postDataJSON();
      if (!firstBody) {
        firstBody = body;
        await pending;
        return route.fulfill({
          status: 503,
          json: { error: "Temporary outage" },
        });
      }
      expect(body).toEqual(firstBody);
      await route.fulfill({ json: { saved: true, id: body.requestId } });
    });
    await send.click();
    await expect(
      feedback.getByRole("button", { name: "Sending…" }),
    ).toBeDisabled();
    release();
    await expect(feedback.getByRole("alert")).toBeVisible();
    expect(firstBody.email).toBe(width === 390 ? "homepage@example.org" : "");
    expect(firstBody.rating).toBe(width === 320 ? 4 : null);
    await send.click();
    await expect(feedback.locator(".listening-thanks")).toBeFocused();
    if (width === 390 || width === 1440) {
      const audit = await new AxeBuilder({ page })
        .include(".signature-footer")
        .include("#play-arcade")
        .include("#public-feedback")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(audit.violations.map((v) => v.id)).toEqual([]);
    }
    console.log(width + "×" + height + " passed");
    await context.close();
  }
} finally {
  await browser.close();
}
