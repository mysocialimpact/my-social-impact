// Local UI contract exercise. No external APIs, accounts, models, calendar writes or payments.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const base = "http://localhost:" + (Number(process.env.PORT) || 3459);
const browser = await chromium.launch();
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
  serviceWorkers: "block",
});
p.setDefaultTimeout(15000);
const fixture = {
  id: "fixture",
  name: "Example customer",
  email: "visitor@example.org",
  organisation: "Example charity",
  founder: false,
};
const slot = "2027-01-04T09:00:00.000Z";
const booking = {
  id: "bb43ac8a-bd0c-42e1-b9fe-4f73af81e538",
  kind: "paid",
  slot,
  deposit: 5000,
  total: 25000,
  balance: 20000,
  brief: "Community calendar\nYour idea\nList local events",
};
const state = { exchanges: [], remaining: 4, assessment: null };
const button = (name) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
let account = null,
  attempts = 0,
  checks = 0,
  availability = 0,
  history = 0,
  failPayment = true;
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
await p.route("**/*", async (route) => {
  const req = route.request(),
    u = new URL(req.url()),
    url = u.pathname;
  if (u.hostname === "js.stripe.com")
    return route.fulfill({
      contentType: "application/javascript",
      body: `window.Stripe=()=>({initEmbeddedCheckout:async options=>{if(!window.testRetry && ${failPayment})throw Error("offline");return {mount(el){const button=document.createElement('button');button.textContent='Complete test checkout';button.onclick=options.onComplete;el.append(button);options.onAnalyticsEvent({eventType:"checkoutRendered"})},destroy(){}}}})`,
    });
  if (u.origin !== base) return route.abort();
  if (!url.startsWith("/api/")) return route.continue();
  const send = (json, status = 200) => route.fulfill({ json, status });
  if (url === "/api/account") return send({ user: account });
  if (url === "/api/ai-readiness")
    return send({
      account: fixture.id,
      revision: 0,
      progress: { results: [] },
    });
  if (url === "/api/progress") return send({ kind: "disabled" });
  if (url.endsWith("/conversation")) {
    if (req.method() === "POST") {
      const d = req.postDataJSON();
      assert.equal(d.expectedExchangeCount, state.exchanges.length);
      state.remaining--;
      state.exchanges.push({
        user: d.message,
        assistant: [
          "Here is your brief.",
          "What should change?",
          "Who will use it?",
          "What needs to happen?",
        ][state.remaining],
        inputMode: "text",
      });
      if (!state.remaining)
        state.assessment = {
          category: "website",
          title: "Community calendar",
          idea: "List local events",
          deliverables: ["A calendar"],
          expectedOutcome: "Find a gig",
          longer: ["Ticket sales"],
          needs: ["Event list"],
          examples: [],
          workingTogether: "Test together",
          cost: "£50 included",
        };
    }
    return send(state);
  }
  if (url.endsWith("/availability"))
    return availability === 0
      ? send({ error: "Calendar unavailable" }, 503)
      : send({ slots: [slot] });
  if (url.endsWith("/quote")) {
    const total = u.searchParams.get("promo") === "CHARITY50" ? 25000 : 50000;
    return send({
      total,
      deposit: 5000,
      balance: total - 5000,
      capacity: 1,
      earlyStartRequired: false,
    });
  }
  if (url.endsWith("/book")) {
    attempts++;
    const body = req.postDataJSON();
    assert.equal(body.includePinky, true);
    assert.equal(body.expectedTotal, 25000);
    assert(body.terms && body.eligibilityConfirmed && body.requestKey);
    return send({
      ...booking,
      status: "held",
      clientSecret: "cs_test_fixture",
      publishableKey: "pk_test_fixture",
    });
  }
  if (url.endsWith("/session")) {
    checks++;
    return send({
      ...booking,
      status: checks === 1 ? "paid-pending-calendar" : "confirmed",
      meetUrl:
        checks === 1 ? undefined : "https://meet.google.com/test-fixture",
    });
  }
  if (url.endsWith("/projects/progress"))
    return history === 0
      ? send({ error: "offline" }, 503)
      : send({
          projects: [
            {
              ...booking,
              status: "confirmed",
              meetUrl: "https://meet.google.com/test-fixture",
            },
          ],
        });
  return send({});
});
try {
  await p.goto(base + "/bespoke-solutions/ai-ready", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await button(/Start assessment/).click();
  for (let i = 0; i < 21; i++) {
    await button(/^3 ·/).click();
    await button(/Next →/).click();
    if (i === 3) await p.reload({ waitUntil: "domcontentloaded" });
  }
  await button("See my snapshot").click();
  await p.getByText("Where to start", { exact: true }).waitFor();
  console.log("PASS AI · 21 ratings, reload, recommendations");
  account = fixture;
  await p.goto(base + "/bespoke-solutions#conversation", {
    waitUntil: "domcontentloaded",
  });
  for (let i = 0; i < 4; i++) {
    await p
      .locator("#pinky-idea")
      .fill(
        [
          "Help with events",
          "A calendar",
          "Local residents",
          "More people find gigs",
        ][i],
      );
    await button("Send to Pinky").click();
    if (i < 3)
      await p
        .getByText("Question " + (i + 1) + " of 3", { exact: true })
        .waitFor();
  }
  await p.getByRole("heading", { name: "Community calendar" }).waitFor();
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.getByRole("heading", { name: "Community calendar" }).waitFor();
  console.log(
    "PASS Pinky · opening idea, three replies, structured brief after reload",
  );
  await p.getByText(/Book your project — just/).click();
  await p
    .locator('#project-booking a[href^="mailto:marcus@mysocialimpact.org"]')
    .first()
    .waitFor();
  availability = 1;
  await button("Try again").click();
  await button(/09:00/).click();
  const sharing = p.getByLabel("Share with The Ideas Shed");
  assert.equal(await sharing.inputValue(), "private");
  await sharing.selectOption("full");
  await button(/Review booking/).click();
  await p.getByLabel("Project rate").selectOption("CHARITY50");
  await p.getByText("£200", { exact: true }).waitFor();
  for (const box of await p.locator("fieldset input[type=checkbox]").all())
    await box.check();
  await button(/Continue to £50 payment/).click();
  await button("Reload the same secure payment").waitFor();
  failPayment = false;
  await p.evaluate(() => {
    window.testRetry = true;
  });
  await button("Reload the same secure payment").click();
  await button("Complete test checkout").waitFor();
  console.log("PASS embedded checkout recovery with simulated Stripe.js");
  // Stripe.js caches its factory. Simulate issuer return through the same project instead of creating another order.
  await p.goto(
    base + "/bespoke-solutions?project_session=" + booking.id + "#kickoff",
    { waitUntil: "domcontentloaded" },
  );
  await p.getByText(/Your payment is verified/).waitFor();
  await p.getByText("You’re booked.", { exact: true }).waitFor();
  assert.equal(attempts, 1);
  assert(checks >= 2);
  console.log(
    "PASS booking · outage recovery, explicit consent, £250/£50/£200, failed embed, single reservation, issuer return, calendar pending, confirmed",
  );
  await p.goto(base + "/reviews#ai-journey", { waitUntil: "domcontentloaded" });
  await button("Retry booking history").waitFor();
  history = 1;
  await button("Retry booking history").click();
  await p.getByText(/Kickoff booked ·/).click();
  await p.getByText("View shared brief and notes").click();
  await p
    .getByText(/Community calendar/)
    .first()
    .waitFor();
  await p.getByText(/Explore SORP 2026/).waitFor();
  await p.locator("#ai-journey select").last().selectOption("people");
  await p.getByText(/Explore Happy Five/).waitFor();
  assert.equal(
    await p.evaluate(() => document.body.scrollWidth <= innerWidth),
    true,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS My Progress · account history retry, shared brief, confirmation and tailored links",
  );
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-2800));
  console.log(errors);
  throw e;
} finally {
  await browser.close();
}
