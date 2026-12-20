// Submit only validated catalogue rows. Never log tokens or individual data.
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const url = "https://www.myimpactdirector.com/api/research";
export async function reconcile(path, key, write = false) {
  if (!/^[a-f0-9]{64}$/.test(key || ""))
    throw Error("Set MID_RESEARCH_KEY in the job secret store");
  const data = readFileSync(path, "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  const expected = new Set(data.map((x) => x.directory));
  if (expected.size !== data.length) throw Error("Duplicate profile in file");
  async function call(path, body) {
    for (let retry = 0; retry < 5; retry++) {
      const r = await fetch(url + path, {
        method: body ? "POST" : "GET",
        headers: {
          authorization: "Bearer " + key,
          "content-type": "application/json",
        },
        redirect: "error",
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(45000),
      });
      if (r.ok) return r.json();
      if (r.status === 429 || r.status >= 500) {
        await delay(
          (Number(r.headers.get("retry-after")) || 2 ** retry) * 1000,
        );
        continue;
      }
      throw Error("HTTP " + r.status + " " + (await r.text()).slice(0, 160));
    }
    throw Error("Retry budget exhausted");
  }
  async function list() {
    const master = new Map();
    let after = "";
    do {
      const { queue, cursor } = await call(after);
      for (const x of queue) {
        const org = x.records[0];
        if (org.data.directory) master.set(org.data.directory, org);
      }
      after = cursor ? "?after=" + encodeURIComponent(cursor) : "";
    } while (after);
    return master;
  }
  const before = await list();
  console.log(
    "Visible profiles before",
    before.size,
    "submitted catalogue",
    data.length,
  );
  if (!write) return before;
  const ids = new Map(),
    counts = {};
  for (let i = 0; i < data.length; i += 100) {
    const rows = await call("/catalogue", data.slice(i, i + 100));
    for (const x of rows) {
      counts[x.status] = (counts[x.status] || 0) + 1;
      if (x.id) ids.set(x.key + "/", x.id);
    }
    console.log(i + rows.length, counts);
  }
  const after = await list();
  for (const d of data) {
    const row = after.get(d.directory);
    if (
      !row ||
      !ids.has(d.directory) ||
      row.id !== ids.get(d.directory) ||
      row.data.certification !== d.certification ||
      (before.has(d.directory) && before.get(d.directory).id !== row.id)
    )
      throw Error("Check protected or unmatched profile " + d.directory);
  }
  console.log("Verified by full read-back", ids.size, "stable IDs", counts);
  return after;
}
if (import.meta.main)
  await reconcile(
    process.argv[2],
    process.env.MID_RESEARCH_KEY,
    process.argv[3] === "--apply",
  );
