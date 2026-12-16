// Run against npm start. QA_BROWSER can select an installed Chromium binary.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
const baseURL = process.env.QA_BASE_URL || "http://localhost:3000";
const route = "/beyond-the-report/marcus";
const errors = [];
const timeout = 45000;

async function open({ width, height }, fallback = false) {
  const page = await browser.newPage({
    baseURL,
    viewport: { width, height },
    isMobile: width < 740,
    hasTouch: width < 740,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(timeout);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((disable) => {
    // Count just the portrait frames, without forcing GPU readbacks.
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      const portrait = type === "webgl2" && this.closest("[data-identity]");
      if (portrait && disable) {
        this.dataset.blocked = "true";
        return null;
      }
      const gl = original.call(this, type, ...options);
      if (portrait && gl && !this.dataset.frames) {
        this.dataset.frames = "0";
        const setFrame = gl.uniform4f.bind(gl);
        gl.uniform4f = (location, time, yaw, pitch, energy) => {
          setFrame(location, time, yaw, pitch, energy);
          this.dataset.yaw = String(yaw);
        };
        const draw = gl.drawArrays.bind(gl);
        gl.drawArrays = (...args) => {
          draw(...args);
          if (args[0] === gl.POINTS)
            this.dataset.frames = String(+this.dataset.frames + 1);
        };
      }
      return gl;
    };
  }, fallback);
  assert.equal((await page.goto(route)).status(), 200);
  return page;
}

try {
  for (const width of [1440, 390]) {
    const page = await open({ width, height: width === 390 ? 940 : 900 });
    const button = (name) => page.getByRole("button", { name });
    const canvas = page.locator('[data-identity="marcus"] canvas');
    const frame = async () => Number(await canvas.getAttribute("data-frames"));
    await expect(button("Play motion")).toBeVisible({ timeout });
    await expect(canvas).toHaveAccessibleName(/Marcus Warry/);
    const first = await frame();
    await page.waitForTimeout(400);
    assert.equal(await frame(), first, "reduced motion should stay still");
    const yaw = async () => Number(await canvas.getAttribute("data-yaw"));
    const initial = await yaw();
    await canvas.press("ArrowLeft");
    await expect.poll(frame, { timeout }).toBeGreaterThan(first);
    assert.ok((await yaw()) < initial);
    await canvas.press("Home");
    await expect.poll(yaw, { timeout }).toBe(initial);
    await button("Play motion").click();
    const start = await frame();
    await expect.poll(frame, { timeout }).toBeGreaterThan(start + 2);
    await button("Pause motion").click();
    await expect(button("Play motion")).toBeVisible({ timeout });
    if (width === 1440) {
      const canLose = await canvas.evaluate((el) => {
        const ext = el.getContext("webgl2").getExtension("WEBGL_lose_context");
        if (!ext) return false;
        window.restorePortrait = () => ext.restoreContext();
        ext.loseContext();
        return true;
      });
      if (canLose) {
        await expect(canvas).toHaveAttribute("tabindex", "-1", { timeout });
        await page.evaluate(() => window.restorePortrait());
        await expect(button("Play motion")).toBeVisible({ timeout });
      }
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.context().close();
    console.log(width + "px portrait controls passed");
  }
  const page = await open({ width: 390, height: 844 }, true);
  await expect(page.locator("canvas[data-blocked]")).toBeAttached({ timeout });
  const fallback = page.locator('[data-identity="marcus"]');
  await expect(fallback).toHaveAttribute("data-ready", "false");
  await expect(fallback.locator("button")).toHaveCount(0);
  await expect(fallback.locator('[aria-hidden="true"]')).toHaveCSS(
    "background-image",
    /marcus\.webp/,
  );
  assert.ok((await page.request.get("/beyond/marcus.webp")).ok());
  assert.deepEqual(errors, []);
  console.log("Static fallback passed");
} finally {
  await browser.close();
}
