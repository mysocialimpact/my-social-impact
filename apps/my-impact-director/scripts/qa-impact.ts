// Run against a local server and a disposable impact_test database built with migrations 001–017.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { database, query, transaction } from "../src/lib/db";
import { resolveVerifiedAccount } from "../src/lib/verified-account";
import { tokenHash } from "../src/lib/access";
import { FOUNDER_EMAILS } from "../src/lib/founder-policy";
const db = new URL(process.env.DATABASE_URL || ""),
  base = new URL(process.env.APP_ORIGIN || "");
assert.ok(
  ["localhost", "127.0.0.1"].includes(db.hostname) &&
    db.pathname === "/impact_test" &&
    base.hostname === "localhost",
);
const root = "artifacts/impact";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
async function cookie(email: string) {
  const id = await transaction((c) =>
      resolveVerifiedAccount(c, email, "Browser fixture"),
    ),
    value = randomBytes(32).toString("base64url");
  await query(
    "INSERT INTO director.access_sessions(token_hash,owner_id,kind,expires_at,verified_email) VALUES($1,$2,'email',now()+interval '10 minutes',$3)",
    [tokenHash(value), id, email],
  );
  return {
    id,
    cookie: { name: "mid_saved", value, domain: "localhost", path: "/" },
  };
}
try {
  const founder = await cookie(FOUNDER_EMAILS[0]),
    customer = await cookie(randomUUID() + "@qa.invalid");
  const title = "Private report " + randomUUID();
  await query(
    "INSERT INTO director.reports(owner_id,title,sha256,file_bytes,consent_version) VALUES($1,$2,$2,'','test')",
    [customer.id, title],
  );
  const page = await browser.newPage();
  await page.goto(base + "founder/impact");
  assert.equal(new URL(page.url()).pathname, "/login");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.context().addCookies([customer.cookie]);
  assert.equal((await page.goto(base + "founder/roadmap"))?.status(), 404);
  assert.equal((await page.goto(base + "founder/impact"))?.status(), 404);
  await page.goto(base + "account/research");
  const form = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  await form
    .getByRole("button", { name: "Allow aggregate research for this report" })
    .click();
  await form.getByRole("button", { name: "Withdraw permission" }).click();
  await form.getByText("No current permission", { exact: false }).waitFor();
  await page.context().clearCookies();
  const refresh = await page.request.get(base + "api/impact/refresh", {
    headers: { authorization: "Bearer " + process.env.CRON_SECRET },
  });
  assert.equal(refresh.status(), 200);
  const values: string[][] = [];
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + "impact");
    await page.evaluate(() => document.fonts.ready);
    assert.equal(
      await page
        .getByRole("link", { name: /Review your impact report — free/ })
        .first()
        .getAttribute("href"),
      "/review",
    );
    assert.equal(await page.getByText(title).count(), 0);
    assert.equal(await page.locator(".impact-audiences article").count(), 4);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "public overflow " + width,
    );
    assert.deepEqual(
      await page
        .locator(".impact-public > section")
        .evaluateAll((nodes) => nodes.map((node) => node.id)),
      [
        "audiences",
        "partnerships",
        "purpose",
        "benchmarking",
        "follow-up",
        "evidence",
      ],
    );
    assert.equal(
      await page
        .getByRole("link", { name: "Review your report. Help us learn." })
        .getAttribute("href"),
      "/review",
    );
    const tile = await page
      .locator(".goal-art img")
      .evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        const canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        const rect = img.getBoundingClientRect();
        return {
          native: [img.naturalWidth, img.naturalHeight],
          square: rect.width === rect.height,
          navy: Array.from(ctx.getImageData(2, 2, 1, 1).data),
        };
      });
    assert.deepEqual(tile, {
      native: [1500, 1500],
      square: true,
      navy: [25, 72, 106, 255],
    });
    values.push(await page.locator(".impact-value").allTextContents());
    await page.screenshot({ path: root + "/public-" + width + ".png" });
    await page.locator("#evidence").scrollIntoViewIfNeeded();
    await page.screenshot({ path: root + "/evidence-" + width + ".png" });
    await page
      .getByRole("link", { name: /Review your impact report — free/ })
      .first()
      .click();
    await page.waitForURL("**/review");
    assert.equal(new URL(page.url()).pathname, "/review");
  }
  await page.context().addCookies([founder.cookie]);
  await page.goto(base + "founder/impact");
  await page
    .getByRole("button", { name: "Refresh from source records" })
    .click();
  await page.getByText("Verified snapshot refreshed.").waitFor();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + "founder/impact");
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(
      await page.locator(".impact-value").allTextContents(),
      values[0],
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "founder overflow " + width,
    );
    await page.screenshot({ path: root + "/founder-" + width + ".png" });
  }
  await page.goto(base + "founder/roadmap");
  const item = page.locator("details").filter({
    has: page.getByText("Social Impact Excellence integration", {
      exact: true,
    }),
  });
  await item.locator("summary").click();
  await item.getByLabel("Next action").fill("Local discovery check");
  await item.getByRole("button", { name: "Save roadmap item" }).click();
  await item.getByText("Change recorded in the audit history.").waitFor();
  await page.reload();
  await page
    .getByText("Next action · Local discovery check")
    .waitFor({ state: "attached" });
  assert.deepEqual(errors, []);
  console.log(
    "Verified public/Founder parity at 320, 390 and 1440 px, privacy, permissions, consent, navigation and roadmap editing.",
  );
} finally {
  await browser.close();
  await database().end();
}
