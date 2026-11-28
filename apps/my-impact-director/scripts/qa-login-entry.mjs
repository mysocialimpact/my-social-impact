import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const baseURL = process.env.QA_BASE_URL || "http://localhost:3000";
const live = process.env.QA_LIVE_AUTH === "1";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
  ...(process.env.HTTPS_PROXY && !baseURL.includes("localhost")
    ? { proxy: { server: process.env.HTTPS_PROXY } }
    : {}),
});
await mkdir("artifacts/login-entry", { recursive: true });
try {
  for (const width of [1440, 1280, 768, 390, 320]) {
    const context = await browser.newContext({
        viewport: { width, height: 1000 },
      }),
      page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (!live)
      await page.route("**/api/account/options", (r) =>
        r.fulfill({ json: { google: false, apple: false, email: true } }),
      );
    for (const path of [
      "/login",
      "/register",
      "/signup",
      "/login?mode=signup",
      "/",
    ]) {
      await page.goto(baseURL + path, {
        waitUntil: "domcontentloaded",
      });
      const entry = page.locator(".site-header .header-auth");
      await entry.waitFor();
      assert.equal(
        await entry.isVisible(),
        true,
        `${path}: header sign-in visible at ${width}`,
      );
      assert.match(await entry.innerText(), /Log in \/ Sign up/);
      assert.equal(await entry.getAttribute("href"), "/login");
      if (path !== "/") {
        for (const provider of ["Google", "Apple", "email"])
          assert.equal(
            await page
              .getByRole("button", {
                name: "Continue with " + provider,
                exact: true,
              })
              .count(),
            1,
          );
        assert.equal(await page.locator("input[type=password]").count(), 0);
        assert.equal(
          await page
            .getByRole("button", { name: "Continue with Google", exact: true })
            .isDisabled(),
          true,
        );
        await page
          .getByRole("button", { name: "Continue with email", exact: true })
          .click();
        await page
          .getByLabel("Email address", { exact: true })
          .fill("qa@example.invalid");
        assert.equal(
          await page
            .locator("form")
            .filter({ has: page.getByLabel("Email address", { exact: true }) })
            .count(),
          1,
        );
      }
      if (width <= 1280) {
        await page.getByRole("button", { name: "Menu", exact: false }).click();
        assert.equal(
          await page
            .getByRole("navigation", { name: "Main navigation" })
            .isVisible(),
          true,
        );
        await page.keyboard.press("Escape");
        assert.equal(await page.locator("#main-nav").isVisible(), false);
        assert.equal(await entry.isVisible(), true);
      }
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
        `${path} overflow at ${width}`,
      );
      if (
        ["/login", "/register", "/"].includes(path) &&
        [1440, 390].includes(width)
      ) {
        await page.screenshot({
          path: `artifacts/login-entry/${path === "/" ? "home" : path.slice(1)}-${width}.png`,
          fullPage: true,
        });
      }
    }
    if (width === 390) {
      await page.goto(baseURL + "/register");
      await page
        .getByRole("button", { name: "Continue with email", exact: true })
        .click();
      const a = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(
        a.violations
          .filter((v) => ["serious", "critical"].includes(v.impact))
          .map((v) => v.id),
        [],
      );
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log(
    "Shared login/register/signup flow, visible header sign-in, keyboard menu, no password duplication, accessibility and responsive widths 320–1440 passed. Provider connections remain unavailable and were not claimed as tested.",
  );
} finally {
  await browser.close();
}
