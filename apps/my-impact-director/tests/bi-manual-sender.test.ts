import { test } from "node:test";
import assert from "node:assert/strict";
import { FOUNDER_OWNER } from "../src/lib/founder-policy";
import {
  checkManualReview,
  manualAccount,
  manualReady,
  founderSender,
} from "../src/lib/bi/manual-sender";
import type { Item } from "../src/lib/bi/model";
const exact = {
  confirm: "Send this email now",
  sender: founderSender,
  recipient: "review@example.org",
  subject: "Review",
  body: "First line\nSecond line",
};
const draft = {
  kind: "draft",
  revision: 3,
  data: {
    ...exact,
    stage: "Approved",
    approvedBy: FOUNDER_OWNER,
    approved: "2026-12-21",
  },
} as unknown as Item;
test("Only the founder can confirm the exact approved single message", () => {
  checkManualReview(draft, FOUNDER_OWNER, 3, exact);
  for (const patch of [
    { body: "Changed" },
    { recipient: "other@example.org" },
    { sender: "other@example.org" },
    { subject: "Changed" },
    { confirm: undefined },
    { bcc: "unexpected@example.org" },
  ])
    assert.throws(() =>
      checkManualReview(draft, FOUNDER_OWNER, 3, { ...exact, ...patch }),
    );
  for (const patch of [
    { sent: "already" },
    { approvedBy: "other" },
    { stage: "Sending" },
    { stage: "Draft prepared" },
    { approved: "" },
  ])
    assert.throws(() =>
      checkManualReview(
        { ...draft, data: { ...draft.data, ...patch } as unknown as Item["data"] },
        FOUNDER_OWNER,
        3,
        exact,
      ),
    );
  assert.throws(() => checkManualReview(draft, FOUNDER_OWNER, 2, exact));
  assert.throws(() => checkManualReview(draft, "other", 3, exact));
});
test("Sender token is separate, production-only and limited to the verified MSI address. No real Gmail calls", async (t) => {
  const env = process.env;
  process.env = {
    ...env,
    VERCEL_ENV: "preview",
    BI_ENABLE_SEND: "true",
    BI_GMAIL_MANUAL_SEND: JSON.stringify({
      client: "test",
      secret: "test",
      refresh: "test",
      email: founderSender,
    }),
  };
  t.after(() => {
    process.env = env;
  });
  assert.equal(manualReady(), false);
  process.env.VERCEL_ENV = "production";
  assert.equal(manualReady(), true);
  let address = "other@example.org",
    scope =
      "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email openid",
    sent = 0;
  t.mock.method(globalThis, "fetch", async (url: string, opts: RequestInit) => {
    if (url === "https://oauth2.googleapis.com/token")
      return Response.json({ access_token: "stub", scope });
    if (url.endsWith("/userinfo"))
      return Response.json({ email: address, verified_email: true });
    assert.equal(
      url,
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    );
    const mime = Buffer.from(
      JSON.parse(String(opts.body)).raw,
      "base64url",
    ).toString();
    assert.ok(
      mime.startsWith(
        "From: Marcus Warry <" +
          founderSender +
          ">\r\nTo: review@example.org\r\n",
      ),
    );
    assert.equal(
      Buffer.from(mime.split("\r\n\r\n")[1], "base64").toString(),
      exact.body,
    );
    sent++;
    return Response.json({ threadId: "test" });
  });
  await assert.rejects(manualAccount());
  address = founderSender;
  const m = await manualAccount();
  await assert.rejects(
    m.send({ ...draft, data: { ...draft.data, sender: "other@example.org" } }),
  );
  assert.equal(sent, 0);
  await m.send(draft);
  assert.equal(sent, 1);
  scope += " https://www.googleapis.com/auth/gmail.modify";
  await assert.rejects(manualAccount());
  process.env.BI_ENABLE_SEND = "false";
  assert.equal(manualReady(), false);
});
