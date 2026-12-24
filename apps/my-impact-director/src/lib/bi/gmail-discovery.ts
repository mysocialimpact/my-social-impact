import { z } from "zod";
import { query, transaction } from "../db";
import { AppError } from "../security";
import { gmailAddresses, mailbox } from "./google";
import { usable, type Item } from "./model";
import { byId, hash, mark, save } from "./store";

const businessInboxes = new Set([
  "marcus@mysocialimpact.org",
  "marcus@theideasshed.com",
]);

type MailEvent = Awaited<
  ReturnType<Awaited<ReturnType<typeof mailbox>>["lookup"]>
>[number];

export function recentExchange(events: MailEvent[], now = Date.now()) {
  const cutoff = new Date(now - 30 * 86400_000).toISOString();
  const outgoing = new Set(
    events.filter((event) => !event.incoming).map((event) => event.thread),
  );
  return events
    .filter(
      (event) =>
        event.incoming &&
        event.time >= cutoff &&
        event.time <= new Date(now).toISOString() &&
        outgoing.has(event.thread) &&
        events.some(
          (sent) =>
            !sent.incoming &&
            sent.thread === event.thread &&
            sent.time < event.time,
        ),
    )
    .sort((a, b) => b.time.localeCompare(a.time))[0];
}

export async function runGmailDiscovery() {
  const result = { checked: 0, matched: 0, unavailable: 0, lookupFailures: 0 };
  if (!process.env.BI_GMAIL_READONLY) return result;
  const positions = gmailAddresses().flatMap((email, index) =>
    businessInboxes.has(email.toLowerCase()) ? [index] : [],
  );
  if (!positions.length) return result;

  const candidates = await transaction(async (client) => {
    const { rows } = await client.query<{ contact: Item; organisation: Item }>(`
      select row_to_json(p) contact, row_to_json(o) organisation
      from director.bi_records p
      join director.bi_records o on o.id=p.org and o.kind='organisation'
      left join director.bi_work w on w.org=o.id and w.stream='Gmail'
      where p.kind='person' and p.data->>'emailStatus'='Verified public'
        and coalesce(p.data->>'name','') ~ '[^[:space:]]+[[:space:]]+[^[:space:]]'
        and coalesce(p.data->>'ended','')='' and coalesce(o.data->>'stage','') <> 'Do not contact'
        and p.data->>'email' <> '' and p.data->>'emailSource' <> '' and p.data->>'verified' <> ''
        and coalesce(w.detail->'discoveryChecked'->>p.id::text,'') < to_char(current_date-2,'YYYY-MM-DD')
        and not exists (
          select 1 from director.bi_records other
          where other.kind='person' and other.id<>p.id and coalesce(other.data->>'ended','')=''
            and lower(other.data->>'email')=lower(p.data->>'email')
        )
      order by w.detail->'discoveryChecked'->>p.id::text nulls first,
        exists (select 1 from director.bi_records r where r.person=p.id and r.kind='relationship') desc,
        p.id
      limit 32
    `);
    await mark(
      client,
      rows.flatMap(({ contact, organisation }) => [contact, organisation]),
    );
    return rows
      .filter(
        ({ contact, organisation }) =>
          usable(contact) &&
          !organisation.blocked &&
          z.email().safeParse(contact.data.email).success,
      )
      .slice(0, 12);
  });
  if (!candidates.length) return result;

  const accounts = await Promise.allSettled(
    positions.map((index) => mailbox(index)),
  );
  const connected = accounts.flatMap((account) =>
    account.status === "fulfilled" ? [account.value] : [],
  );
  result.unavailable = accounts.length - connected.length;
  if (!connected.length) return result;

  function checkBatch(batch: typeof candidates) {
    return Promise.allSettled(
      batch.map(async ({ contact, organisation }) => {
        const lookups = await Promise.allSettled(
          connected.map((account) =>
            account.lookup(contact.data.email, undefined, true),
          ),
        );
        const responses = lookups.flatMap((entry) =>
          entry.status === "fulfilled" ? [entry.value] : [],
        );
        const complete = responses.length === businessInboxes.size;
        for (const entry of lookups)
          if (entry.status === "rejected") {
            const error = entry.reason;
            const category =
              error instanceof SyntaxError
                ? "json"
                : error instanceof AppError
                  ? "provider"
                  : error instanceof z.ZodError
                    ? "validation"
                    : error instanceof TypeError
                      ? "transport"
                      : error?.name === "TimeoutError"
                        ? "timeout"
                        : "other";
            console.warn(
              JSON.stringify({ event: "gmail_discovery_lookup", category }),
            );
          }
        const event = recentExchange(responses.flat());
        const duplicate =
          event &&
          (
            await query(
              `select 1 from director.bi_records where person=$1
        and kind='relationship' and data->>'type'='Mutual correspondence'
        and data->>'thread'=$2 and data->>'lastContact'>=$3 limit 1`,
              [contact.id, event.thread, event.time.slice(0, 10)],
            )
          ).length;
        if (event && !duplicate) {
          await save(
            "gmail-discovery",
            {
              kind: "relationship",
              org: organisation.id,
              person: contact.id,
              request: `gmail-${contact.id}-mutual-${event.time.replace(/[^0-9]/g, "")}-${hash(event.thread).slice(0, 16)}`,
              source: event.thread,
              confidence: 100,
              data: {
                type: "Mutual correspondence",
                name: "Gmail · sent and received",
                thread: event.thread,
                lastContact: event.time.slice(0, 10),
              },
            },
            async (client) => {
              const currentContact = await byId(client, contact.id);
              const currentOrganisation = await byId(client, organisation.id);
              await mark(client, [currentContact, currentOrganisation]);
              if (
                currentContact.revision !== contact.revision ||
                !usable(currentContact) ||
                currentOrganisation.blocked ||
                currentOrganisation.data.stage === "Do not contact"
              ) {
                throw new AppError(
                  409,
                  "The contact changed during Gmail discovery.",
                );
              }
            },
          );
        }
        if (complete) {
          await query(
            `update director.bi_work set detail=detail || jsonb_build_object(
          'discoveryChecked', coalesce(detail->'discoveryChecked','{}'::jsonb) || jsonb_build_object($2::text,now()::text)
        ) where org=$1 and stream='Gmail'`,
            [organisation.id, contact.id],
          );
        }
        return {
          complete,
          matched: !!event,
          failures: lookups.length - responses.length,
        };
      }),
    );
  }
  const checked = [];
  for (let offset = 0; offset < candidates.length; offset += 4) {
    checked.push(...(await checkBatch(candidates.slice(offset, offset + 4))));
  }
  result.checked = checked.filter(
    (entry) => entry.status === "fulfilled" && entry.value.complete,
  ).length;
  result.matched = checked.filter(
    (entry) => entry.status === "fulfilled" && entry.value.matched,
  ).length;
  result.lookupFailures = checked.reduce(
    (total, entry) =>
      total + (entry.status === "fulfilled" ? entry.value.failures : 1),
    0,
  );
  return result;
}
