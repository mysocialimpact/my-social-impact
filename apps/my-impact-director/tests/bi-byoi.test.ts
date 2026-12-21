import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { database, query } from "../src/lib/db";
import { POST } from "../src/app/api/byoi/mcp/route";
import { POST as token } from "../src/app/api/byoi/token/route";
import {
  client,
  redirect,
  resource,
  consent,
  status,
  revoke,
  authorization,
} from "../src/lib/bi/byoi-auth";
import { evidence } from "../src/lib/bi/byoi-tools";
import { founderSender } from "../src/lib/bi/manual-sender";
import type { Item } from "../src/lib/bi/model";
const verifier = randomBytes(40).toString("base64url");
const params = new URLSearchParams({
  resource,
  client_id: client,
  redirect_uri: redirect,
  response_type: "code",
  state: "test",
  scope: "bi.read bi.write",
  code_challenge_method: "S256",
  code_challenge: createHash("sha256").update(verifier).digest("base64url"),
});
test("only ChatGPT callback, scoped resource and S256", () => {
  assert.equal(authorization(params), true);
  for (const k of [
    "resource",
    "client_id",
    "redirect_uri",
    "code_challenge_method",
    "scope",
  ]) {
    const p = new URLSearchParams(params);
    p.set(k, "other");
    assert.throws(() => authorization(p));
  }
});
test("Gmail evidence binds exact draft and thread", () => {
  const d = {
    recipient: "test@example.invalid",
    subject: "Private",
    body: "Hello",
    stage: "Draft prepared",
  };
  const x = { data: d, updated: "2026-01-01" } as unknown as Item;
  const msg = {
    id: "1234567890ab",
    threadId: "123",
    internalDate: String(Date.parse("2026-02-01")),
    labelIds: ["SENT"],
    payload: {
      mimeType: "text/plain",
      body: { data: Buffer.from("Hello").toString("base64url") },
      headers: [
        { name: "From", value: founderSender },
        { name: "To", value: d.recipient },
        { name: "Subject", value: d.subject },
      ],
    },
  };
  const a = {
    event: "sent" as const,
    draft: "id",
    request: "test",
    revision: 1,
    messageId: msg.id,
  };
  const result = evidence(x, msg, a);
  assert.equal(result.stage, "Contacted");
  assert.throws(() => evidence(x, msg, { ...a, messageId: "mismatch" }));
  assert.throws(() =>
    evidence({ ...x, data: { ...d, body: "Edited" } }, msg, a),
  );
  const reply = {
    ...msg,
    id: "new",
    internalDate: String(Date.parse("2026-02-02")),
    labelIds: ["INBOX"],
    payload: {
      ...msg.payload,
      headers: [
        { name: "From", value: d.recipient },
        { name: "To", value: founderSender },
      ],
    },
  };
  const sent = { ...x, data: { ...d, ...result } } as unknown as Item;
  const b = { ...a, event: "replied" as const, messageId: "new" };
  assert.equal(evidence(sent, reply, b).stage, "Replied");
  assert.throws(() => evidence(sent, { ...reply, threadId: "unrelated" }, b));
});
test(
  "independent HTTP client and isolated Postgres with no session cookies",
  { skip: process.env.BYOI_ISOLATED_TEST !== "1" },
  async () => {
    const db = new URL(process.env.DATABASE_URL!);
    assert.equal(db.hostname, "127.0.0.1");
    assert.equal(db.pathname, "/my_impact_director_validation");
    assert.equal(db.username, "byoitest");
    const server = createServer(async (req, res) => {
      const chunks = [];
      for await (const b of req) chunks.push(b);
      const r = await (req.url === "/token" ? token : POST)(
        new Request("http://localhost" + req.url, {
          method: "POST",
          headers: req.headers as Record<string, string>,
          body: Buffer.concat(chunks),
        }),
      );
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(await r.text());
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    const url =
      "http://127.0.0.1:" + (server.address() as { port: number }).port;
    const exchange = async (p: Record<string, string>) =>
      fetch(url + "/token", {
        method: "POST",
        body: new URLSearchParams({ resource, client_id: client, ...p }),
      });
    let access = "";
    async function connect(write: boolean) {
      const code = new URL(await consent(params, write)).searchParams.get(
        "code",
      )!;
      const p = {
        code,
        grant_type: "authorization_code",
        code_verifier: verifier,
        redirect_uri: redirect,
      };
      assert.equal(
        (await exchange({ ...p, code_verifier: "x".repeat(45) })).status,
        400,
      );
      const r = await exchange(p);
      assert.equal(r.status, 200);
      const t = await r.json();
      access = t.access_token;
      assert.equal((await exchange(p)).status, 400);
      return t.refresh_token;
    }
    async function call(name: string, args: object) {
      const r = await fetch(url + "/mcp", {
        method: "POST",
        headers: access ? { authorization: "Bearer " + access } : {},
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name, arguments: args },
        }),
      });
      const j = await r.json();
      return r.status !== 200
        ? r.status
        : j.result.isError
          ? j.result.content[0].text
          : JSON.parse(j.result.content[0].text);
    }
    let org = "";
    try {
      const view = { view: "drafts" };
      assert.equal(await call("read_dashboard", view), 401);
      org = (
        await query<{ id: string }>(
          "insert into director.bi_records(kind,data) values('organisation',$1) returning id",
          [{ name: "Synthetic only" }],
        )
      )[0].id;
      const person = (
        await query(
          "insert into director.bi_records(kind,org,data) values('person',$1,$2) returning id",
          [org, { name: "Synthetic", email: "test@example.invalid" }],
        )
      )[0].id;
      const edit = {
        org,
        person,
        subject: "Example",
        body: "Synthetic only",
        request: "test-create",
      };
      await connect(false);
      assert.ok((await call("read_dashboard", view)).rows);
      assert.ok((await status()).read_at);
      assert.match(await call("save_draft", edit), /outside/);
      assert.ok(!(await status()).write_at);
      const refresh_token = await connect(true);
      const rotated = await exchange({
        grant_type: "refresh_token",
        refresh_token,
      });
      const next = await rotated.json();
      assert.equal(await call("read_dashboard", view), 401);
      access = next.access_token;
      assert.equal(
        (await exchange({ grant_type: "refresh_token", refresh_token })).status,
        400,
      );
      assert.ok(
        (await call("read_dashboard", { view: "opportunities", org })).rows,
      );
      assert.equal(
        (await call("read_dashboard", { view: "reports", org })).records,
        0,
      );
      const created = await call("save_draft", edit);
      assert.ok(created.id, JSON.stringify(created));
      assert.equal((await call("save_draft", edit)).replay, true);
      const patch = {
        ...edit,
        draft: created.id,
        revision: 1,
        subject: "Changed",
        request: "test-edit",
      };
      const get = async () =>
        (await call("read_dashboard", { ...view, draft: created.id })).rows[0];
      assert.equal((await call("save_draft", patch)).revision, 2);
      assert.equal((await get()).subject, "Changed");
      assert.match(
        await call("save_draft", { ...patch, request: "test-stale" }),
        /revision/,
      );
      assert.match(
        await call("save_draft", { ...patch, stage: "Contacted" }),
        /arguments/,
      );
      assert.match(await call("send", {}), /outside/);
      assert.match(
        await call("reconcile_gmail", {
          draft: created.id,
          revision: 2,
          messageId: "1234567890ab",
          request: "test-sent",
          event: "sent",
        }),
        /unavailable/,
      );
      assert.equal((await get()).stage, "Draft prepared");
      assert.equal(
        (
          await call("save_draft", {
            ...patch,
            revision: 2,
            subject: edit.subject,
            request: "test-restore",
          })
        ).revision,
        3,
      );
      assert.equal((await get()).subject, edit.subject);
      assert.ok((await status()).write_at);
      await revoke();
      assert.equal(await call("read_dashboard", view), 401);
      assert.equal(
        (
          await exchange({
            grant_type: "refresh_token",
            refresh_token: next.refresh_token,
          })
        ).status,
        400,
      );
    } finally {
      server.close();
      if (org)
        await query("delete from director.bi_records where id=$1", [org]);
      await database().end();
    }
  },
);
