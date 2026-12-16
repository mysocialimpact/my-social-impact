import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER || undefined,
});
try {
  for (const width of [1440, 820, 390, 320]) {
    const mobile = width < 600;
    const page = await browser.newPage({
      baseURL: process.env.QA_BASE_URL || "http://localhost:3000",
      viewport: { width, height: mobile ? 844 : 940 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/social-impact-excellence", { waitUntil: "load" });
    await page.addStyleTag({
      content: "html {scroll-behavior:auto!important}",
    });
    const pillars = page.locator("#pillars button[aria-controls]");
    await expect(pillars).toHaveCount(5);
    for (const button of await pillars.all()) {
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator("#pillar-detail h2")).toBeVisible();
    }
    await page.locator("#pillar-detail button").click();
    await expect(pillars.first()).toHaveAttribute("aria-expanded", "true");
    await pillars.first().click();
    await expect(page.locator("#pillar-detail")).toBeHidden();
    await page.getByText("View presentation").click();
    const deck = page.locator("#presentation");
    const slide = deck.locator("section:visible");
    await expect(deck).toBeInViewport();
    for (let index = 0; index < 8; index++) {
      await expect(slide).toHaveAttribute(
        "aria-labelledby",
        "sie-title-" + index,
      );
      assert(
        await slide.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        "Slide " + index + " overflows at " + width,
      );
      for (const img of await slide.locator("img").all()) {
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(() => img.evaluate((el) => el.naturalWidth))
          .toBeGreaterThan(0);
      }
      if (index < 7) await deck.getByLabel("Next slide").click();
    }
    await deck.getByLabel("Previous slide").click();
    await deck.press("ArrowLeft");
    await expect(slide).toHaveAttribute("aria-labelledby", "sie-title-5");
    await deck.locator("nav button").first().click();
    if (mobile) {
      await slide.evaluate((el) => {
        for (const [type, clientX] of [
          ["touchstart", 240],
          ["touchend", 60],
        ]) {
          const touch = new Touch({
            identifier: 0,
            target: el,
            clientX,
            clientY: 100,
          });
          el.dispatchEvent(
            new TouchEvent(type, {
              bubbles: true,
              touches: [touch],
              changedTouches: [touch],
            }),
          );
        }
      });
    } else await deck.press("ArrowRight");
    await expect(slide).toHaveAttribute("aria-labelledby", "sie-title-1");
    const stages = page.locator("#journey button[aria-pressed]");
    await expect(stages).toHaveCount(5);
    for (const stage of await stages.all()) {
      await stage.click();
      await expect(stage).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#journey [aria-live] small")).toContainText(
        await stage.locator("span").innerText(),
      );
    }
    await page.locator("#journey [aria-live] button").click();
    await expect(stages.first()).toHaveAttribute("aria-pressed", "true");
    await page.locator("#excellence-example summary").click();
    await page.locator("#excellence-example select").first().selectOption("5");
    await expect(page.locator("#excellence-example output")).toContainText(
      "3.4 / 5",
    );
    await page.locator("#excellence-platform summary").click();
    await expect(page.locator("#excellence-platform details a")).toBeVisible();
    assert(
      await page
        .locator("#main article")
        .first()
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      "Page overflow at " + width,
    );
    for (const link of await page.locator('#main a[href*="snapshot"]').all())
      await expect(link).toHaveAttribute("href", "/excellence/snapshot");
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
