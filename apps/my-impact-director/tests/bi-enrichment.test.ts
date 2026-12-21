import { strict as assert } from "node:assert";
import { test } from "node:test";
import { inspectWebsitePage } from "../src/lib/bi/website-research";
import { matchingProfile } from "../src/lib/bi/people-search";

test("independent leadership cards retain each name, role and its own links", () => {
  const record = inspectWebsitePage({
    url: "https://example.org/our-team",
    html: `
    <h2>Our Team</h2><section>
      <article><h6>Chris Tree</h6><p>Co-CEO</p><a href="https://uk.linkedin.com/in/chris-tree">Profile</a>
        <a href="mailto:chris@example.org">Email Chris</a></article>
      <article><h6>Alex Lake</h6><p>Co-CEO</p><a href="mailto:info@example.org">Inbox</a></article>
    </section>
    <footer><a href="tel:+441173334444">Call</a><a href="https://maps.google.com/?place=one">70 Victoria Street, London, SW1E 6SQ</a></footer>`,
  });
  assert.deepEqual(
    record.people.map((p) => p.data.name),
    ["Chris Tree", "Alex Lake"],
  );
  assert.equal(
    record.people[0].data.linkedin,
    "https://www.linkedin.com/in/chris-tree",
  );
  assert.equal(record.people[0].data.email, "chris@example.org");
  assert.equal(record.people[1].data.email, undefined);
  assert.equal(record.organisation.businessEmail, "info@example.org");
  assert.equal(record.organisation.businessPhone, "+441173334444");
  assert.equal(
    record.organisation.businessAddress,
    "70 Victoria Street, London, SW1E 6SQ",
  );
});

test("historical news and nearby headings do not create current roles", () => {
  const result = inspectWebsitePage({
    url: "https://example.org/news/old-profile",
    html: "<article><h3>Chris Tree</h3><p>Chief Executive Officer</p><p>In loving memory</p></article>",
  });
  assert.equal(result.people.length, 0);
});

test("require direct profile and agreement between public result name and employer", () => {
  const a = {
    url: "https://uk.linkedin.com/in/chris-tree",
    title: "Chris Tree - Leaf Ltd | LinkedIn",
  };
  const employer = { name: "Leaf Ltd" };
  assert.equal(matchingProfile("Chris Tree", employer, [a]), a.url);
  assert.equal(
    matchingProfile("Chris Tree", employer, [
      { ...a, title: "Chris Tree - Another employer" },
    ]),
    undefined,
  );
  assert.equal(
    matchingProfile("Chris Tree", employer, [
      { ...a, url: "https://linkedin.com/company/leaf" },
    ]),
    undefined,
  );
  assert.equal(
    matchingProfile("Chris Tree", employer, [
      a,
      { ...a, url: "https://www.linkedin.com/in/a-different-chris" },
    ]),
    undefined,
  );
});
