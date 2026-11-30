import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";

const base = process.env.QA_BASE_URL || "http://localhost:3013";
const dir = process.env.QA_SCREENSHOTS || "artifacts/about";
const local = new URL(base).hostname === "localhost";
const slots =
  local && process.env.QA_ABOUT_SLOTS
    ? JSON.parse(await readFile(process.env.QA_ABOUT_SLOTS, "utf8"))
    : null;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER,
  args: ["--no-sandbox"],
  ...(!local && process.env.HTTPS_PROXY
    ? { proxy: { server: process.env.HTTPS_PROXY } }
    : {}),
});
try {
  for (const width of [390, 1440, 320, 768, 1024]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 500 ? 844 : 900 },
      timezoneId: width < 500 ? "Africa/Kampala" : "Europe/London",
      reducedMotion: "reduce",
      permissions: ["clipboard-read", "clipboard-write"],
      ignoreHTTPSErrors: true,
    });
    const page = await context.newPage();
    if (slots)
      await page.route("**/api/about/introduction", (route) =>
        route.fulfill({ json: slots }),
      );
    await page.goto(base + "/about");
    await page.evaluate(() => document.fonts.ready);
    const article = page.locator(".about-story"),
      index = page.getByRole("navigation", { name: "On this page" });
    await article
      .getByRole("heading", { name: /Make the most of AI/ })
      .waitFor();
    const sectionIds = await article
      .locator("[data-chapter]")
      .evaluateAll((elements) => elements.map((e) => e.id));
    for (const id of sectionIds)
      assert.equal(await index.locator('a[href="#' + id + '"]').count(), 1);
    const snapshot = async (name) =>
      page.screenshot({ path: path.join(dir, name + "-" + width + ".png") });
    await snapshot("about");
    async function jump(id) {
      const select = index.getByRole("combobox");
      if (await select.isVisible()) await select.selectOption(id);
      else await index.locator('a[href="#' + id + '"]').click();
      await page.waitForFunction((id) => document.activeElement?.id === id, id);
    }
    await jump("our-people");
    const photos = article.locator("#our-people img");
    assert.deepEqual(
      await photos.evaluateAll((imgs) => imgs.map((i) => i.alt)),
      ["Marcus Warry ACA", "Dr Chris Arnold"],
    );
    await photos.last().scrollIntoViewIfNeeded();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#our-people img")].every(
        (i) => i.complete && i.naturalWidth > 0,
      ),
    );
    await snapshot("portraits");
    await jump("contact");
    const email = article.getByRole("link", {
      name: "Email Marcus ↗",
      exact: true,
    });
    assert.equal(
      await email.getAttribute("href"),
      "mailto:marcus@mysocialimpact.org",
    );
    await article.getByRole("button", { name: /Copy Marcus/ }).click();
    await article.getByText("Email address copied.", { exact: true }).waitFor();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      "marcus@mysocialimpact.org",
    );
    await snapshot("contact");
    await jump("intro-chat");
    const picker = article.locator(".intro-picker");
    const buttons = picker.locator(".intro-times button");
    await buttons.first().waitFor();
    await picker.getByRole("button", { name: "Next dates" }).click();
    await picker.getByRole("button", { name: "Previous dates" }).click();
    await buttons.first().focus();
    await page.keyboard.press("Enter");
    assert.match(
      await picker.locator(".intro-zone").innerText(),
      new RegExp(width < 500 ? "Africa/Kampala" : "Europe/London"),
    );
    await picker.getByLabel("Your name").waitFor();
    await picker.getByLabel("Your email").waitFor();
    assert.equal(
      await picker.getByRole("button", { name: "Confirm booking" }).isEnabled(),
      true,
    );
    assert.equal(await picker.locator("a[href^='mailto:']").count(), 0);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await snapshot("calendar");
    if (width === 390 || width === 1440) {
      const axe = await new AxeBuilder({ page })
        .include(".about-story")
        .include(".site-header")
        .include(".chapter-index")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      assert.deepEqual(
        axe.violations.map((v) => ({
          id: v.id,
          targets: v.nodes.map((n) => n.target),
        })),
        [],
      );
    }
    assert.equal(
      await article
        .getByRole("link", { name: /book a professional consultation/i })
        .getAttribute("href"),
      "/book",
    );
    await page.goto(base + "/contact?service=improvement");
    await page.waitForURL("**/about?service=improvement#contact");
    assert.match(
      new URL(await email.getAttribute("href")).searchParams.get("subject"),
      /Improve/i,
    );
    assert.equal(await page.locator("#contact select").count(), 0);
    assert.equal(
      await page.locator(".signature-footer a[href='/about#contact']").count(),
      1,
    );
    console.log(
      width +
        "px passed: anchors, portraits, clipboard, contact, diary, local time and layout.",
    );
    await context.close();
  }
} finally {
  await browser.close();
}
