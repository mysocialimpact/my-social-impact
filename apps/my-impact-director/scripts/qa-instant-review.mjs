// Browser contract test. Intercept every API call, including upload, so a
// release smoke test never stores a report or starts a paid assessment.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { randomUUID } from "node:crypto";

const base = process.env.QA_BASE_URL || "http://localhost:3200";
const browser = await chromium.launch({
  executablePath: process.env.QA_BROWSER || undefined,
  args: ["--no-sandbox"],
  ...(base.startsWith("https://") && process.env.HTTPS_PROXY
    ? { proxy: { server: process.env.HTTPS_PROXY } }
    : {}),
});
const routes = [
  ["/great-british-impact-challenge", "uk"],
  ["/african-impact-challenge", "africa"],
  ["/great-african-impact-challenge", "africa"],
  ["/review?from=gbic", "uk"],
  ["/review"],
  ["/review?from=funders"],
  ["/impact-report-reviews"],
];
try {
  for (const width of [1440, 390]) {
    for (const [path, region] of routes) {
      const p = await browser.newPage({
        viewport: { width, height: 920 },
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(15000);
      const problems = [];
      p.on("pageerror", (error) => {
        console.log(error.message);
        problems.push(error.message);
      });
      let guest = false,
        signedIn = false,
        submitted;
      const campaign = region
        ? {
            pending: true,
            region,
            types: [],
            festive:
              path === "/great-british-impact-challenge" && width === 390,
          }
        : undefined;
      const id = randomUUID(),
        upload = randomUUID(),
        bodies = [];
      let parts = 0,
        interrupted = false;
      const preview = {
        rating: { percent: 75, label: "Strong" },
        areas: [
          "Purpose",
          "Leadership",
          "Data",
          "Delivery",
          "Communications",
        ].map((name) => ({ name, percent: 75 })),
        strengths: [{ heading: "Purpose", detail: "A clear goal." }],
        note: "Your reporting shows a clear goal.",
      };
      await p.route("**/api/**", async (r) => {
        const url = new URL(r.request().url()).pathname;
        function reply(json) {
          return r.fulfill({ json });
        }
        if (url === "/api/assessment-checkout/status")
          return reply({
            level: "everyday",
            reports: [],
            ownedTiers: [],
            bundle: true,
            customerLevel: "everyday",
          });
        if (url === "/api/account/options") return reply({ email: true });
        if (url === "/api/save" && r.request().method() === "POST") {
          signedIn =
            r.request().postDataJSON().next === "/reviews/" + id + "?results=1";
          return reply({ verified: signedIn });
        }
        if (url === "/api/account")
          return reply({
            user: signedIn
              ? {
                  id: "account",
                  email: "tester@example.invalid",
                  emailVerified: true,
                }
              : guest
                ? { id: "fixture", anonymous: true }
                : null,
          });
        if (url === "/api/visitor") {
          guest = true;
          return reply({ ok: true });
        }
        if (url === "/api/uploads")
          return reply({ id: upload, chunkSize: 3000000 });
        if (url === "/api/uploads/" + upload) {
          if (r.request().method() === "PUT") {
            if (path === "/review" && !interrupted) {
              interrupted = true;
              return r.fulfill({
                status: 400,
                json: { error: "Synthetic interruption" },
              });
            }
            parts++;
            return reply({ ok: true });
          }
          bodies.push(r.request().postDataJSON());
          return reply({ id });
        }
        if (url === "/api/reviews/" + id + "/challenge") {
          submitted = r.request().postDataJSON();
          return reply({ ok: true });
        }
        if (url === "/api/reviews/" + id && signedIn) {
          const version = "test-snapshot-v1-excellence";
          const result = {
            framework: "excellence",
            version,
            context: { organisation: "Example", title: "Sample" },
            scores: {
              excellence: {
                overall: 75,
                provisional: false,
                principles: preview.areas.map((a) => ({
                  name: a.name,
                  score: 15,
                  maximum: 20,
                  coverage: 4,
                  tests: [],
                })),
              },
            },
            actions: {
              summary: "Results",
              actions: [],
              strengths: [],
              opportunities: [],
            },
            limitations: [],
          };
          return reply({
            id,
            framework: "excellence",
            version,
            commercial_model: "snapshot_v1",
            status: "complete",
            full: true,
            organisation: "Example",
            title: "Sample",
            siblings: [],
            result,
            challenge: campaign,
          });
        }
        if (url === "/api/reviews/" + id)
          return reply({
            id,
            framework: "excellence",
            status: "complete",
            commercial_model: "snapshot_v1",
            title: "Sample",
            full: false,
            preview,
            challenge: campaign,
          });
        return reply({});
      });
      await p.goto(base + path, { waitUntil: "load" });
      const input = p.locator("#hero-report-file");
      await p.locator("#upload-terms").waitFor();
      assert.equal(
        await p
          .locator(
            "#upload :is(input:not([type=file]),fieldset,select,textarea)",
          )
          .count(),
        region === "africa" ? 1 : 0,
      );
      if (region === "africa") {
        const choice = p.locator(".benchmark-choice input");
        assert.equal(await choice.isChecked(), false);
        if (width === 1440) await choice.check();
      }
      assert.equal(await input.isEnabled(), true);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (path === "/review") {
        await input.setInputFiles({
          name: "bad.txt",
          mimeType: "text/plain",
          buffer: Buffer.alloc(45),
        });
        await p.locator(".upload-failure").waitFor();
        assert.equal(guest, false);
      }
      const content = "%PDF-1.7" + "x".repeat(128);
      if (width === 390)
        await input.setInputFiles({
          name: "example.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from(content),
        });
      else
        await p.locator("#upload .dropzone").evaluate((el, text) => {
          const dt = new DataTransfer();
          dt.items.add(
            new File([text], "example.pdf", { type: "application/pdf" }),
          );
          el.dispatchEvent(
            new DragEvent("drop", {
              bubbles: true,
              cancelable: true,
              dataTransfer: dt,
            }),
          );
        }, content);
      if (path === "/review") {
        await p.getByRole("button", { name: "Retry upload" }).click();
        assert.equal(interrupted, true);
      }
      await p.waitForURL("**/reviews/" + id + "*");
      assert.equal(parts, 1);
      assert.equal(bodies.length, 1);
      const [payload] = bodies;
      assert.equal(payload.campaign?.region, region);
      assert.equal(payload.consent, true);
      assert.equal(payload.qualityConsent, false);
      assert.equal(payload.reportContext, undefined);
      assert.equal(payload.challenge, undefined);
      if (region === "africa")
        assert.equal(payload.campaign.benchmarkOptIn, width === 1440);
      if (region)
        assert.ok(
          Object.keys(payload.campaign).every(
            (k) =>
              ["region", "visit", "suggestedTypes"].includes(k) ||
              (region === "africa" && k === "benchmarkOptIn"),
          ),
        );
      if (campaign?.festive && p.url().includes("unwrap=1"))
        await p.getByRole("button", { name: /Open my present/ }).click();
      await p.locator(".se-dial").waitFor();
      assert.match(await p.locator(".se-dial").innerText(), /75/);
      assert.equal(await p.locator(".se-pillars button").count(), 5);
      assert.equal(
        await p.locator("#original-free-snapshot input[name=domain]").count(),
        0,
      );
      const login = p.locator("#save-progress a");
      assert.equal(
        new URL(await login.getAttribute("href"), base).searchParams.get(
          "next",
        ),
        "/reviews/" + id + "?results=1",
      );
      assert.ok(
        await p.evaluate(
          () =>
            document.getElementById("assessment-scores").getBoundingClientRect()
              .bottom <=
            document.getElementById("save-progress").getBoundingClientRect()
              .top +
              1,
        ),
      );
      if (path === routes[0][0] || path === routes[1][0]) {
        await login.click();
        await p.waitForURL("**/login?next=*");
        assert.equal(
          new URL(p.url()).searchParams.get("next"),
          "/reviews/" + id + "?results=1",
        );
        await p.getByRole("button", { name: "Continue with email" }).click();
        await p
          .getByLabel("Email address", { exact: true })
          .fill("tester@example.invalid");
        await p.getByRole("button", { name: /Email my sign-in link/ }).click();
        await p.waitForURL("**/reviews/" + id + "?results=1");
        await p.locator(".se-saved").waitFor();
        await p
          .locator("summary", { hasText: "Compare with similar organisations" })
          .click();
        await p.locator("input[name=domain]").fill("example.org");
        if (region === "africa")
          await p.locator("select[name=country]").selectOption("Uganda");
        await p.locator("input[value=charity]").check();
        await p
          .getByRole("button", { name: /Save organisation details/ })
          .click();
        await p
          .getByText("Organisation details saved for verification.")
          .waitFor();
        assert.deepEqual(submitted, {
          organisation: "Example",
          types: ["charity"],
          domain: "example.org",
          country: region === "uk" ? "United Kingdom" : "Uganda",
        });
      }
      assert.deepEqual(problems, []);
      console.log(width, path, "passed");
      await p.close();
    }
  }
} finally {
  await browser.close();
}
