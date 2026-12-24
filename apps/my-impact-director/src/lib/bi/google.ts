import { encodeEmail } from "./manual-sender";
import { z } from "zod";
import { setTimeout as delay } from "node:timers/promises";
import { AppError } from "../security";
import { bad } from "./store";
import type { Item } from "./model";
function gmailConfig(secondary = false) {
  const email = secondary
    ? process.env.BI_GOOGLE_SECONDARY_EMAIL
    : process.env.BI_GOOGLE_EMAIL;
  const refresh = secondary
    ? process.env.BI_GOOGLE_SECONDARY_REFRESH
    : process.env.BI_GOOGLE_REFRESH;
  const client = secondary
    ? process.env.BI_GOOGLE_SECONDARY_CLIENT || process.env.BI_GOOGLE_CLIENT
    : process.env.BI_GOOGLE_CLIENT;
  const secret = secondary
    ? process.env.BI_GOOGLE_SECONDARY_SECRET || process.env.BI_GOOGLE_SECRET
    : process.env.BI_GOOGLE_SECRET;
  return email && refresh && client && secret
    ? { email, refresh, client, secret }
    : undefined;
}
const readOnlyScope = "https://www.googleapis.com/auth/gmail.readonly";
const bundle = z
  .object({
    client: z.string().min(1),
    secret: z.string().min(1),
    accounts: z
      .array(
        z.object({ email: z.email(), refresh: z.string().min(1) }).strict(),
      )
      .min(1)
      .max(5),
  })
  .strict();
function readOnlyAccounts() {
  const raw = process.env.BI_GMAIL_READONLY;
  if (!raw) return [];
  try {
    const { accounts, client, secret } = bundle.parse(JSON.parse(raw));
    if (
      new Set(accounts.map((x) => x.email.toLowerCase())).size !==
      accounts.length
    )
      throw Error();
    return accounts.map((x) => ({ ...x, client, secret }));
  } catch {
    return bad("The Gmail setup is incomplete. Reconnect the inboxes.");
  }
}
function searchMailboxes(): (boolean | number)[] {
  if (process.env.BI_GMAIL_READONLY) return readOnlyAccounts().map((_, i) => i);

  const primary = gmailConfig();
  const secondary = gmailConfig(true);
  return [
    ...(primary ? [false] : []),
    ...(secondary &&
    secondary.email.toLowerCase() !== primary?.email.toLowerCase()
      ? [true]
      : []),
  ];
}
export function gmailAddresses() {
  try {
    return searchMailboxes().map((i) => configFor(i)!.email);
  } catch {
    return [];
  }
}
export const gmailReady = () => gmailAddresses().length > 0;
function configFor(i: boolean | number) {
  if (!process.env.BI_GMAIL_READONLY)
    return typeof i === "boolean" ? gmailConfig(i) : undefined;
  return readOnlyAccounts()[typeof i === "boolean" ? Number(i) : i];
}
export async function gmailHealth() {
  return Promise.all(
    searchMailboxes().map(async (i) => {
      const email = configFor(i)!.email;
      try {
        await mailbox(i);
        return { email, ok: true };
      } catch {
        return { email, ok: false };
      }
    }),
  );
}

export const sending = () =>
  !process.env.BI_GMAIL_READONLY &&
  Boolean(gmailConfig()) &&
  process.env.BI_ENABLE_SEND === "true" &&
  process.env.VERCEL_ENV === "production";

export async function lookupCorrespondence(email: string) {
  const accounts = searchMailboxes();
  if (!accounts.length)
    throw new AppError(503, "Gmail authorisation is not configured.");
  const found = await Promise.allSettled(
    accounts.map(async (secondary) => (await mailbox(secondary)).lookup(email)),
  );
  const events = found.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
  if (!events.length && found.some((result) => result.status === "rejected"))
    throw new AppError(
      503,
      "Some Gmail inboxes could not be checked. Check inbox access in Settings and try again.",
    );
  return events.sort((a, b) => b.time.localeCompare(a.time));
}

export async function mailbox(secondary: boolean | number = false) {
  const readOnly = !!process.env.BI_GMAIL_READONLY;
  const config = configFor(secondary);
  if (!config)
    throw new AppError(503, "Gmail authorisation is not configured.");
  const auth = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: config.client,
      client_secret: config.secret,
      refresh_token: config.refresh,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!auth.ok) bad("Reauthorise Gmail for " + config.email + ".");
  const { access_token, scope } = await auth.json();
  if (!access_token || (readOnly && scope !== readOnlyScope))
    return bad(
      "Reauthorise " + config.email + " with Gmail read-only access only.",
    );
  async function call(path: string, raw?: string, scheduled = false) {
    if (readOnly && raw !== undefined) return bad("Gmail is read-only.");
    const request = () =>
      fetch("https://gmail.googleapis.com/gmail/v1/users/me/" + path, {
        headers: {
          Authorization: "Bearer " + access_token,
          "Content-Type": "application/json",
        },
        method: raw ? "POST" : "GET",
        body: raw ? JSON.stringify({ raw }) : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
    let r = await request().catch(async (error) => {
      if (!scheduled || raw !== undefined) throw error;
      await delay(750);
      return request();
    });
    if (
      scheduled &&
      raw === undefined &&
      [429, 500, 502, 503, 504].includes(r.status)
    ) {
      await delay(750);
      r = await request();
    }
    if (scheduled && !r.ok)
      console.warn(
        JSON.stringify({ event: "gmail_discovery_http", status: r.status }),
      );
    if (!r.ok)
      bad(
        "Gmail request failed. Check permissions and delivery before retrying.",
      );
    return r.json();
  }
  const from = z.email().parse((await call("profile")).emailAddress);
  if (from.toLowerCase() !== config.email.toLowerCase())
    bad("Unexpected mailbox");
  return {
    async evidence(id: string) {
      if (!readOnly || !/^[0-9a-f]{10,32}$/i.test(id))
        return bad("Read-only Gmail evidence required");
      return call(
        "messages/" +
          id +
          "?format=full&fields=id,threadId,internalDate,labelIds,payload",
      );
    },
    async send(draft: Item) {
      if (readOnly || secondary || !sending())
        bad("Sending is disabled for this mailbox");
      const raw = encodeEmail(draft, from);
      const { threadId } = await call("messages/send", raw);
      return {
        threadId: z
          .string()
          .regex(/^[\w-]+$/)
          .parse(threadId),
        sender: from,
      };
    },
    async lookup(email: string, threadId?: string, recent = false) {
      z.email().parse(email);
      const list: { id: string }[] = threadId ? [{ id: threadId }] : [];
      if (!threadId) {
        let pageToken: string | undefined;
        let count = 0;
        do {
          const params = new URLSearchParams({
            maxResults: recent ? "3" : "5",
            fields: "threads(id),nextPageToken,resultSizeEstimate",
            q:
              (recent ? "newer_than:30d " : "") +
              "{from:" +
              email +
              " to:" +
              email +
              "}",
          });
          if (pageToken) params.set("pageToken", pageToken);
          const page = await call("threads?" + params, undefined, recent);
          list.push(...(page?.threads || []));
          pageToken = page?.nextPageToken;
        } while (!recent && pageToken && ++count < 4);
      }
      const results = [];
      let failed = false;
      for (let offset = 0; offset < list.length; offset += 4) {
        const batch = await Promise.allSettled(
          list.slice(offset, offset + 4).map(async ({ id }) => {
            const { messages } = await call(
              "threads/" +
                encodeURIComponent(id) +
                "?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Auto-Submitted&metadataHeaders=List-Id&metadataHeaders=Precedence&fields=messages(internalDate,labelIds,payload(headers))",
              undefined,
              recent,
            );
            return { id, messages };
          }),
        );
        failed ||= batch.some((thread) => thread.status === "rejected");
        for (const thread of batch) {
          if (thread.status !== "fulfilled") continue;
          const { id, messages } = thread.value;
          for (const msg of messages ?? []) {
            const time = Number(msg.internalDate);
            const headers = msg.payload?.headers ?? [];
            if (!Number.isFinite(time) || time <= 0 || !Array.isArray(headers))
              continue;
            if (
              msg.labelIds?.some((v: string) =>
                ["DRAFT", "SPAM", "TRASH"].includes(v),
              )
            )
              continue;
            if (
              headers.some(
                (h: { name: string; value: string }) =>
                  /^list-id$/i.test(h.name) ||
                  (/^auto-submitted$/i.test(h.name) &&
                    !/^no$/i.test(h.value)) ||
                  (/^precedence$/i.test(h.name) &&
                    /bulk|list|junk/i.test(h.value)),
              )
            )
              continue;
            const header = (name: string): string[] =>
              String(
                headers.find(
                  (h: { name: string }) => h.name.toLowerCase() === name,
                )?.value || "",
              )
                .toLowerCase()
                .match(/[\w.+-]+@[\w.-]+/g) || [];
            const incoming = header("from").includes(email.toLowerCase());
            if (
              !incoming &&
              !(
                header("to").includes(email.toLowerCase()) &&
                msg.labelIds?.includes("SENT")
              )
            )
              continue;
            results.push({
              incoming,
              time: new Date(time).toISOString(),
              thread:
                "https://mail.google.com/mail/u/?authuser=" +
                encodeURIComponent(from) +
                "#all/" +
                id,
            });
          }
        }
      }
      if (failed && (recent || !results.length))
        throw new AppError(
          503,
          "Gmail couldn’t check every thread. Try the check again shortly.",
        );
      return results.sort((a, b) => b.time.localeCompare(a.time));
    },
  };
}
export async function company(number: string) {
  if (!process.env.COMPANIES_HOUSE_KEY)
    bad("Companies House key not configured");
  const base =
    "https://api.company-information.service.gov.uk/company/" +
    z
      .string()
      .regex(/^[A-Z0-9]{8}$/)
      .parse(number);
  async function get(path: string) {
    const r = await fetch(base + path, {
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(process.env.COMPANIES_HOUSE_KEY + ":").toString("base64"),
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) bad("Check the company number and Companies House access");
    return r.json();
  }
  const [p, officers, accounts] = await Promise.all([
    get(""),
    get("/officers"),
    get("/filing-history?category=accounts&items_per_page=1"),
  ]);
  const latest = accounts.items?.[0];
  return {
    legalName: p.company_name,
    companyStatus: p.company_status,
    incorporated: p.date_of_creation,
    directors: officers.items
      .filter(
        (x: { resigned_on: string; officer_role: string }) =>
          !x.resigned_on && x.officer_role === "director",
      )
      .map((x: { name: string }) => x.name)
      .join(", "),
    yearEnd: p.accounts?.last_accounts?.made_up_to,
    accounts: latest?.description,
    accountsUrl: latest?.transaction_id
      ? "https://find-and-update.company-information.service.gov.uk/company/" +
        number +
        "/filing-history/" +
        latest.transaction_id +
        "/document?format=pdf&download=0"
      : undefined,
  };
}
