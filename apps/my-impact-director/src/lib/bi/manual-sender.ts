import { z } from "zod";
import { AppError } from "../security";
import type { Item } from "./model";
import { FOUNDER_OWNER } from "../founder-policy";
export const founderSender = "marcus@mysocialimpact.org";
const settings = z
  .object({
    client: z.string().min(1),
    secret: z.string().min(1),
    refresh: z.string().min(1),
    email: z.literal(founderSender),
  })
  .strict();
function config() {
  if (
    process.env.VERCEL_ENV !== "production" ||
    process.env.BI_ENABLE_SEND !== "true"
  )
    return;
  try {
    return settings.parse(JSON.parse(process.env.BI_GMAIL_MANUAL_SEND || ""));
  } catch {
    return;
  }
}
export const manualReady = () => !!config();
export function checkManualReview(
  x: Item,
  actor: string,
  revision: number | undefined,
  value: unknown,
) {
  const review = z
    .object({
      confirm: z.literal("Send this email now"),
      sender: z.literal(founderSender),
      recipient: z.email(),
      subject: z
        .string()
        .min(1)
        .regex(/^[^\r\n]+$/),
      body: z.string().min(1),
    })
    .strict()
    .safeParse(value);
  if (
    actor !== FOUNDER_OWNER ||
    x.data.approvedBy !== actor ||
    !x.data.approved ||
    x.kind !== "draft" ||
    x.data.stage !== "Approved" ||
    x.revision !== revision ||
    x.data.sent ||
    !review.success ||
    review.data.sender !== x.data.sender ||
    review.data.recipient !== x.data.recipient ||
    review.data.subject !== x.data.subject ||
    review.data.body !== x.data.body
  )
    throw new AppError(
      409,
      "Review and approve this exact version before sending.",
    );
}
export async function manualAccount() {
  const c = config();
  const fail = () =>
    new AppError(
      403,
      "Check the separate Google sending permission for " +
        founderSender +
        ". No email was sent.",
    );
  if (!c) throw fail();
  const auth = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: c.client,
      client_secret: c.secret,
      refresh_token: c.refresh,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!auth.ok) throw fail();
  const { scope, access_token } = await auth.json();
  const scopes = new Set(String(scope).split(" "));
  if (
    !access_token ||
    !scopes.has("https://www.googleapis.com/auth/gmail.send") ||
    !scopes.has("https://www.googleapis.com/auth/userinfo.email") ||
    [...scopes].some(
      (x) =>
        ![
          "https://www.googleapis.com/auth/gmail.send",
          "https://www.googleapis.com/auth/userinfo.email",
          "openid",
        ].includes(x),
    )
  )
    throw fail();
  const headers = {
    Authorization: "Bearer " + access_token,
    "Content-Type": "application/json",
  };
  const profile = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!profile.ok) throw fail();
  const identity = await profile.json();
  if (
    identity.verified_email !== true ||
    identity.email?.toLowerCase() !== founderSender
  )
    throw fail();
  return {
    async send(draft: Item) {
      if (
        draft.data.sender !== founderSender ||
        draft.data.stage !== "Approved" ||
        draft.data.approvedBy !== FOUNDER_OWNER ||
        draft.data.sent
      )
        throw fail();
      const raw = encodeEmail(draft, founderSender);
      const result = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
        {
          method: "POST",
          headers,
          body: JSON.stringify({ raw }),
          redirect: "error",
          signal: AbortSignal.timeout(12000),
        },
      );
      if (!result.ok)
        throw new Error("Check delivery in Gmail before retrying.");
      return {
        sender: founderSender,
        threadId: z
          .string()
          .regex(/^[\w-]+$/)
          .parse((await result.json()).threadId),
      };
    },
  };
}
export function encodeEmail(draft: Item, from: string) {
  const { recipient, subject, body } = draft.data;
  if (!subject || !body || /[\r\n]/.test(subject))
    throw new Error("Check email subject and body");
  z.email().parse(from);
  return Buffer.from(
    [
      "From: Marcus Warry <" + from + ">",
      "To: " + z.email().parse(recipient),
      "Subject: =?UTF-8?B?" + Buffer.from(subject).toString("base64") + "?=",
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      Buffer.from(body)
        .toString("base64")
        .match(/.{1,76}/g)
        ?.join("\r\n"),
    ].join("\r\n"),
  ).toString("base64url");
}
