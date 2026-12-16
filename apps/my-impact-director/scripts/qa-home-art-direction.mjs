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
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    const sectionJump = page.getByRole("combobox", {
      name: "Jump to a section",
    });
    await expect(sectionJump).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await sectionJump.selectOption("reporting-journey");
    await expect(page).toHaveURL(/#reporting-journey$/);
    await expect(page.locator(".meet-proposition a.button")).toHaveAttribute(
      "href",
      "/review",
    );
    await expect(
      page.locator("#intelligence .preview-compare a"),
    ).toHaveAttribute("href", "/pricing");
    await expect(page.locator('header a[href="/games"]')).toHaveCount(0);
    await expect(page.locator('footer a[href="/games"]')).toHaveCount(1);
    if (width >= 1281) {
      await expect(page.locator(".header-frameworks")).toBeVisible();
      await expect(
        page.locator('.header-frameworks a[href="/impact-design-review"]'),
      ).toBeVisible();
    } else {
      await expect(page.locator(".header-future-compact")).toBeVisible();
      const menu = page.locator("header.simple-header .menu-toggle");
      await menu.click();
      await page.evaluate(() =>
        window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false })),
      );
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(menu).toHaveAttribute("aria-expanded", "false");
    }
    await expect(
      page.locator('main a[href="/games"], #play-arcade, main iframe'),
    ).toHaveCount(0);
    await expect(page.locator('img[src*="folded-paper"]')).toHaveCount(0);
    await expect(page.locator(".report-cycle")).toBeVisible();
    await expect(page.locator(".assessment-panel")).toHaveCount(3);
    const finding = page.locator(".product-example").first();
    await finding.getByRole("radio", { name: "Claims Code" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      finding.getByRole("heading", { name: /community input/ }),
    ).toBeVisible();
    await finding.getByRole("radio", { name: "Impact Design Review" }).check();
    const applyEdit = finding.getByRole("button", {
      name: "Apply suggested edit",
    });
    await applyEdit.click();
    await expect(applyEdit).toHaveAttribute("aria-pressed", "true");
    await expect(
      finding.getByText(
        "People expected to gain access through funded projects",
      ),
    ).toBeVisible();
    const scoring = page.locator(".score-example");
    await expect(scoring.locator(".score-example-total strong")).toHaveText(
      "65",
    );
    await scoring.getByRole("radio", { name: "Revised draft" }).check();
    await expect(scoring.locator(".score-example-total strong")).toHaveText(
      "70",
    );
    const peerExample = scoring.getByRole("checkbox");
    await peerExample.check();
    await expect(scoring.getByText(/Fictional peer range/)).toBeVisible();
    await peerExample.uncheck();
    await expect(scoring.getByText(/Fictional peer range/)).toHaveCount(0);
    const feedback = page.locator("#public-feedback");
    await feedback.locator("summary").click();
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
        .include("#reporting-journey")
        .include("#first-job")
        .include("#review-example")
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
