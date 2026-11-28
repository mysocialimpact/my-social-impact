import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const base = process.env.QA_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER,
  args: ["--no-sandbox"],
  ...(!base.includes("localhost") && process.env.HTTPS_PROXY
    ? { proxy: { server: process.env.HTTPS_PROXY } }
    : {}),
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const hero = page.locator(".page-hero");
  await page.goto(base);
  await expect(hero.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const homeHeight = await hero.evaluate((el) => el.offsetHeight);
  for (const path of [
    "/about",
    "/pricing",
    "/services/digitisation",
    "/methodology/impact-report-excellence",
  ]) {
    await page.goto(base + path);
    await expect
      .poll(() => hero.evaluate((el) => el.offsetHeight))
      .toBe(homeHeight);
  }
  await page.goto(base + "/pricing");
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 1920, height: 600 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => hero.evaluate((el) => el.scrollWidth <= el.clientWidth))
      .toBe(true);
    await expect(hero.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await expect
    .poll(() => hero.evaluate((el) => el.offsetHeight))
    .toBe(homeHeight);
  const lead = hero.locator(".hero-spread > :first-child");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(lead).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(lead).toHaveCSS("animation-name", "hero-settle");
  const staticPage = await browser.newPage({ javaScriptEnabled: false });
  await staticPage.goto(base + "/about");
  await expect(staticPage.getByRole("heading", { level: 1 })).toBeVisible();
  assert.equal(await staticPage.locator(".page-hero").count(), 1);
  console.log(
    "Shared hero heights, resizing, motion preferences and static rendering passed.",
  );
} finally {
  await browser.close();
}
