import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRobots, assertPublicAddress } from "../src/lib/public-fetch";
import { reportUrl, preparePage, renderPage } from "../src/lib/report-link";
import { extractPages } from "../src/lib/documents";
import { festiveChallenge } from "../src/lib/challenge-season";

const source = new URL("https://report.example/2026");
test("report links require public HTTPS without credentials", () => {
  assert.equal(
    reportUrl(" https://report.example/2026#outcomes ").href,
    source.href,
  );
  for (const link of [
    "http://report.example",
    "https://name:pass@report.example",
    "https://localhost",
    "https://report.example:8080",
    "file:///test",
    "not a link",
  ])
    assert.throws(() => reportUrl(link));
  for (const ip of [
    "127.0.0.1",
    "::1",
    "10.12.12.1",
    "169.254.169.254",
    "::ffff:192.168.1.7",
  ])
    assert.throws(() => assertPublicAddress(ip));
});
test("a cached site policy is evaluated separately for each resource", async () => {
  const cache = new Map([
    [source.origin, Promise.resolve("User-agent: *\nDisallow: /restricted")],
  ]);
  await checkRobots(source.href, undefined, cache);
  await assert.rejects(
    checkRobots(source.origin + "/restricted/image.png", undefined, cache),
    /does not permit/,
  );
});
test("empty interactive shells do not start an assessment", async () => {
  await assert.rejects(
    preparePage(
      Buffer.from(
        "<nav>" +
          "menu ".repeat(80) +
          "</nav><main>Sign in<script>loading()</script></main>",
      ),
      source,
    ),
    /couldn’t read enough/,
  );
});
test(
  "static report imports preserve figures and produce the same private document on retry",
  { skip: process.platform !== "linux" || process.arch !== "x64" },
  async () => {
    const { title, html } = await preparePage(
      Buffer.from(`<title>Annual impact</title><script>hidden()</script><main><h1>Our outcomes</h1><nav>Private navigation</nav><iframe src="https://example.com"></iframe>
 <p onclick="hidden()">We invested £5,000 in education.</p><table><tr><th>Participants</th><td>824</td></tr></table>
 <details><summary>How we measured this</summary><p>${"Our independent survey captured changes in attendance. ".repeat(9)}</p></details></main>`),
      source,
    );
    assert.equal(title, "Annual impact");
    assert.doesNotMatch(html, /hidden\(\)|iframe|Private navigation|onclick/);
    const first = await renderPage(html);
    const text = (await extractPages(first)).map((p) => p.text).join(" ");
    assert.match(text, /£5,000/);
    assert.match(text, /824/);
    assert.match(text, /independent survey/);
    assert.ok(first.equals(await renderPage(html)));
  },
);
test("one seasonal switch handles early closure and the January changeover", () => {
  const prev = process.env.GBIC_FESTIVE;
  try {
    delete process.env.GBIC_FESTIVE;
    assert.equal(festiveChallenge(Date.parse("2026-12-24")), true);
    assert.equal(festiveChallenge(Date.parse("2027-01-06")), false);
    process.env.GBIC_FESTIVE = "off";
    assert.equal(festiveChallenge(Date.parse("2026-12-24")), false);
  } finally {
    if (prev === undefined) delete process.env.GBIC_FESTIVE;
    else process.env.GBIC_FESTIVE = prev;
  }
});
