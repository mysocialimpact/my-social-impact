import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { query, database } from "../src/lib/db";
import { tokenHash } from "../src/lib/access";
import { workspaces } from "../src/lib/workspace";
import { sourceFile } from "../src/lib/reviews";
assert.equal(
  new URL(process.env.DATABASE_URL!).pathname,
  "/my_impact_director_validation",
);
const id = "library-qa-" + randomUUID(),
  other = id + "-other",
  email = id + "@example.invalid",
  owner = { id, email, name: "Library QA", founder: false },
  stranger = { ...owner, id: other, founder: true };
const base = process.env.QA_BASE_URL || "http://localhost:3044",
  folder = "artifacts/report-library";
const pdf = await PDFDocument.create();
pdf.addPage().drawText("Annual impact report");
pdf.addPage().drawText("Community findings");
const bytes = Buffer.from(await pdf.save());
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  await query(
    "INSERT INTO director.users(id,email,name,email_verified_at) VALUES ($1,$2,'Library QA',now())",
    [id, email],
  );
  let last = 0;
  for (const size of [1, 10, 50, 105]) {
    await query(
      `WITH inserted AS (INSERT INTO director.reports(owner_id,title,organisation,reporting_period,sha256,file_bytes,consent_version,created_at)
 SELECT $1,'Community impact '||i,CASE WHEN i=1 THEN 'Archive Foundation' ELSE 'Community Trust' END,'2024–25',i::text,$2,'qa',now()-make_interval(days=>(110-i)) FROM generate_series($3::int,$4::int) i RETURNING id,created_at)
 INSERT INTO director.reviews(report_id,version,framework,status,created_at,updated_at) SELECT id,'qa-document','document','complete',created_at,created_at FROM inserted`,
      [id, bytes, last + 1, size],
    );
    last = size;
    const result = await workspaces(owner, undefined, {
      page: 1,
      filter: "all",
      search: "",
    });
    assert.equal(result.length, Math.min(size, 11));
    assert.equal(result[0].title, "Community impact " + size);
  }
  const [archive] = await workspaces(owner, undefined, {
    page: 1,
    filter: "all",
    search: "archive foundation",
  });
  await query(
    `INSERT INTO director.reviews(report_id,version,framework,status,result)
 SELECT $1,'qa-'||f,f,'complete',jsonb_build_object('scores',jsonb_build_object(f,jsonb_build_object('overall',72,'principles','[]'::jsonb)),'actions',jsonb_build_object('summary','Clear community outcomes.','actions',jsonb_build_array(jsonb_build_object('title','Explain reach','detail','Label the chart.')))) FROM unnest(ARRAY['claims','excellence','report']) f`,
    [archive.id],
  );
  const list = (
    page: number,
    filter: "all" | "completed" | "progress" = "all",
    search = "",
  ) => workspaces(owner, undefined, { page, filter, search });
  assert.equal((await list(1))[0].id, archive.id);
  assert.equal((await list(11)).length, 5);
  assert.equal((await list(1, "completed")).length, 1);
  await query(
    "UPDATE director.reviews SET status='running' WHERE report_id=(SELECT id FROM director.reports WHERE owner_id=$1 AND title='Community impact 3')",
    [id],
  );
  assert.equal((await list(1, "progress")).length, 1);
  assert.equal((await list(1, "all", "2024–25")).length, 11);
  const all = new Set();
  for (let page = 1; page <= 11; page++)
    for (const row of (await list(page)).slice(0, 10)) all.add(row.id);
  assert.equal(all.size, 105);
  assert.equal(
    (
      await workspaces(stranger, undefined, {
        page: 1,
        filter: "all",
        search: id,
      })
    ).length,
    0,
  );
  await assert.rejects(
    workspaces(stranger, String(archive.root_id), undefined, true),
  );
  await assert.rejects(sourceFile(stranger, String(archive.root_id)));
  assert.deepEqual(await sourceFile(owner, String(archive.root_id)), bytes);
  const token = randomBytes(32).toString("base64url");
  await query(
    "INSERT INTO director.access_sessions(token_hash,owner_id,kind,expires_at) VALUES($1,$2,'email',now()+interval '15 minutes')",
    [tokenHash(token), id],
  );
  await mkdir(folder, { recursive: true });
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 980 },
    });
    await context.addCookies([{ name: "mid_saved", value: token, url: base }]);
    const page = await context.newPage();
    let sources = 0;
    page.on("request", (r) => {
      if (r.url().endsWith("/source")) sources++;
    });
    await page.goto(base + "/reviews");
    await expect(page.locator(".lib-row")).toHaveCount(3);
    await expect(page.locator(".progress-link:visible").first()).toHaveText("My Progress");
    await page.locator(".lib-expand").click();
    await expect(page.locator(".lib-row")).toHaveCount(10);
    await page.screenshot({ path: folder + "/list-" + width + ".png" });
    await page.locator(".lib-paging button").last().click();
    await expect(page.locator(".lib-paging")).toContainText("Page 2");
    await page.getByLabel("Search your library").fill("Archive Foundation");
    await expect(page.locator(".lib-row")).toHaveCount(1);
    await page.locator(".lib-row").click();
    await expect(page.locator(".lib-detail h2")).toHaveText(
      "Community impact 1",
    );
    await expect(page.locator(".lib-detail article").first()).toContainText(
      "72",
    );
    await expect(page.locator(".lib-detail article").first()).toContainText(
      "Clear community outcomes.",
    );
    assert.equal(sources, 0);
    assert.equal(await page.locator(".lib-list").isVisible(), width > 800);
    await page.locator(".lib-detail").scrollIntoViewIfNeeded();
    await page.screenshot({ path: folder + "/detail-" + width + ".png" });
    await page.getByRole("button", { name: "Read original PDF" }).click();
    await expect(page.locator(".lib-reader")).toContainText("Page 1 of 2");
    await expect
      .poll(() =>
        page.locator("canvas").evaluate((c) => (c as HTMLCanvasElement).width),
      )
      .toBeGreaterThan(300);
    await page
      .locator(".lib-reader")
      .getByRole("button", { name: "Next", exact: true })
      .click();
    await expect(page.locator("canvas")).toHaveAttribute(
      "aria-label",
      "Original PDF page 2",
    );
    const download = await context.request.get(
      base + (await page.getByText("Download original").getAttribute("href")),
    );
    assert.deepEqual(await download.body(), bytes);
    assert.match(download.headers()["content-disposition"], /attachment/);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await page.getByRole("button", { name: "← Report library" }).click();
    await expect(page.locator(".lib-list")).toBeVisible();
    await context.close();
  }
  console.log(
    "Library passed: 1/10/50/105 documents, all pages, update order, search, filters, scores, ownership, PDF rendering, download, desktop and mobile.",
  );
} finally {
  await browser.close();
  await query("DELETE FROM director.access_sessions WHERE owner_id=$1", [id]);
  await query("DELETE FROM director.reports WHERE owner_id=$1", [id]);
  await query("DELETE FROM director.verified_addresses WHERE owner_id=$1", [
    id,
  ]);
  await query("DELETE FROM director.users WHERE id=$1", [id]);
  await database().end();
}
