// Read only the scoped workstream token. Never accept a database URL or session cookie.
const key = process.env.MID_RESEARCH_KEY;
if (!key || !/^[a-f0-9]{64}$/.test(key))
  throw Error("Set MID_RESEARCH_KEY in the workstream secret store");
const endpoint = "https://www.myimpactdirector.com/api/research";
async function call(after = "", value) {
  const response = await fetch(endpoint + after, {
    redirect: "error",
    headers: {
      Authorization: "Bearer " + key,
      "content-type": "application/json",
    },
    method: value ? "POST" : "GET",
    body: value ? JSON.stringify(value) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw Error(
      response.status +
        " " +
        ((await response.json().catch(() => ({}))).error ||
          "Research unavailable"),
    );
  return response.json();
}
if (process.argv[2] === "submit") {
  const { createInterface } = await import("node:readline");
  for await (const line of createInterface({ input: process.stdin })) {
    if (!line.trim()) continue;
    const input = JSON.parse(line);
    const result = await call(input.stream ? "/work" : "", input);
    console.log(JSON.stringify({ request: input.request, ...result }));
  }
} else {
  const rows = [];
  let after = "",
    order;
  do {
    const { queue, priorities, cursor } = await call(after);
    rows.push(...queue);
    order = priorities;
    after = cursor ? "?after=" + encodeURIComponent(cursor) : "";
  } while (after);
  rows.sort(
    (a, b) =>
      order.indexOf(a.priority) - order.indexOf(b.priority) ||
      b.gaps.length - a.gaps.length,
  );
  for (const row of rows)
    if (process.argv[2] !== "incomplete" || row.gaps.length)
      console.log(JSON.stringify(row));
}
