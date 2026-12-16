import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";

const path = "/social-impact-claims-code";
const url = new URL(path, process.env.QA_BASE_URL || "http://localhost:3000");
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER || undefined,
  args: ["--no-sandbox"],
  ...(process.env.HTTPS_PROXY
    ? {
        proxy: {
          server: process.env.HTTPS_PROXY,
          bypass: "localhost,127.0.0.1",
        },
      }
    : {}),
});
const dir = "artifacts/browser";
await mkdir(dir, { recursive: true });
try {
  for (const width of [1440, 390]) {
    const desktop = width === 1440;
    const context = await browser.newContext({
      viewport: { width, height: desktop ? 900 : 844 },
      hasTouch: !desktop,
      reducedMotion: desktop ? "no-preference" : "reduce",
    });
    const page = await context.newPage();
    const code = page.getByRole("region", {
      name: "Would you publish this claim?",
    });
    const next = code.getByRole("button", { name: /Next ·|Compare claims/ });
    const activate = async (target) => {
      if (!desktop) return target.tap();
      await expect(target).toBeFocused();
      await page.keyboard.press("Enter");
    };
    const tab = async () => {
      if (desktop) await page.keyboard.press("Tab");
    };
    const shoot = async (name) => {
      await code.evaluate((el) =>
        Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
      );
      await page.screenshot({ path: `${dir}/claims-${name}-${width}.png` });
    };
    await page.goto(url.href);
    await page.evaluate(() => document.fonts.ready);
    const links = page.getByRole("link", {
      name: "Get a free assessment",
      exact: true,
    });
    await expect(links).toHaveCount(2);
    const start = page.getByRole("link", { name: "Try the Code" });
    await expect(links.first()).toBeInViewport({ ratio: 1 });
    await expect(start).toBeInViewport({ ratio: 1 });
    await shoot("hero");
    const tiles = page
      .getByRole("region", { name: "Who it’s for" })
      .locator("details");
    await expect(tiles).toHaveCount(6);
    for (const tile of await tiles.all()) {
      await tile.locator("summary").click();
      await expect(tile.locator("p")).toBeVisible();
      await tile.locator("summary").click();
    }
    await start.focus();
    await activate(start);
    const records = code.locator("details:has(p) > summary");
    await expect(records.first()).toBeInViewport();
    await expect(code.locator("li")).toHaveCount(5);
    await expect(next).toBeDisabled();
    await expect(code.locator("blockquote")).toHaveText(
      "“Our workshops got 18 people into work.”",
    );
    await expect(
      code.getByRole("heading", { name: "Would you publish this claim?" }),
    ).toBeInViewport({ ratio: 1 });
    await shoot("challenge");
    for (const record of await records.all()) {
      await tab();
      await activate(record);
      await expect(record.locator("+ p")).toBeVisible();
    }
    await expect(next).toBeEnabled();
    async function advance() {
      const name = await next.innerText();
      await tab();
      await activate(next);
      await expect(
        code.getByRole("heading", {
          name: name.split(" · ")[1] || "Would you publish this claim?",
        }),
      ).toBeVisible();
    }
    await advance();
    await tab();
    await activate(code.getByRole("button", { name: /Our workshops helped/ }));
    await expect(next).toBeDisabled();
    await tab();
    await activate(code.getByRole("button", { name: /18 people said/ }));
    await expect(code.locator("blockquote")).toContainText(
      "said they had started paid work",
    );
    await tab();
    await tab();
    await advance();
    async function toggle(i) {
      const item = code.getByRole("checkbox").nth(i);
      if (desktop) {
        await expect(item).toBeFocused();
        await page.keyboard.press("Space");
      } else await item.tap();
    }
    await tab();
    await toggle(0);
    await expect(code.locator("blockquote")).toContainText("follow-up survey");
    await tab();
    await toggle(1);
    await expect(code.locator("blockquote")).toContainText("18 of the 50");
    await tab();
    await advance();
    await tab();
    await toggle(0);
    await tab();
    await toggle(1);
    await expect(next).toBeDisabled();
    await toggle(1);
    await tab();
    await toggle(2);
    await tab();
    await advance();
    await tab();
    await activate(
      code.getByRole("button", { name: "Follow up with more participants." }),
    );
    await tab();
    await tab();
    await advance();
    await expect(code.locator("blockquote")).toHaveText([
      "“Our workshops got 18 people into work.”",
      "“18 of the 50 people who answered our follow-up survey said they had started paid work.”",
    ]);

    await shoot("comparison");
    await tab();
    await activate(code.getByRole("button", { name: "Try again" }));
    await expect(next).toBeDisabled();
    if (!desktop) {
      const reference = code
        .locator("details")
        .filter({ hasText: "All five principles" });
      await reference.locator("summary").tap();
      await expect(reference.locator("dt")).toHaveCount(5);
    }
    const audit = await new AxeBuilder({ page })
      .include("main article")
      .analyze();
    expect(
      audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    for (const link of await links.all()) {
      await link.click();
      await page.waitForURL(
        "https://www.myimpactdirector.com/impact-report-reviews#upload",
      );
      await expect(page.locator("#upload input[type=file]")).toBeEnabled();
      await expect(page.locator("#upload .dropzone")).toBeInViewport();
      console.log(width, "Reached live upload", page.url());
      await page.goto(url.href);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
