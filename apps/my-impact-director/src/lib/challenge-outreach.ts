import { query } from "./db";
import type { Region } from "./challenge-regions";

const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export async function recordChallengeEmailOpen(token: string) {
  if (!uuid.test(token)) return;
  await query(
    `update director.challenge_outreach_email
       set first_open_at = now()
     where token = $1 and sent_at is not null and first_open_at is null
       and open_consent_at <= sent_at and open_consent_source is not null`,
    [token],
  );
}

export async function recordChallengeEmailVisit(token: string, region: Region) {
  if (!uuid.test(token)) return;
  await query(
    `update director.challenge_outreach_email
       set first_visit_at = now()
     where token = $1 and region = $2 and sent_at is not null and first_visit_at is null`,
    [token, region],
  );
}

export async function challengeEmailReport(region: Region, days: number) {
  const [totals, messages] = await Promise.all([
    query<{
      drafts: number;
      sent: number;
      visits: number;
      eligible: number;
      opens: number;
    }>(
      `select count(*) filter (where sent_at is null)::int drafts,
        count(sent_at)::int sent, count(first_visit_at)::int visits,
        count(*) filter (where open_consent_at <= sent_at and open_consent_source is not null)::int eligible,
        count(first_open_at)::int opens
       from director.challenge_outreach_email
       where region = $1 and ($2::int = 0 or coalesce(sent_at, created_at) >= now() - make_interval(days => $2::int))`,
      [region, days],
    ),
    query<{
      label: string;
      sent: boolean;
      visited: boolean;
      can_open: boolean;
      image_loaded: boolean;
    }>(
      `select recipient_label label, sent_at is not null sent, first_visit_at is not null visited,
        coalesce(open_consent_at <= sent_at and open_consent_source is not null, false) can_open,
        first_open_at is not null image_loaded
       from director.challenge_outreach_email
       where region = $1 and ($2::int = 0 or coalesce(sent_at, created_at) >= now() - make_interval(days => $2::int))
       order by created_at desc, token limit 100`,
      [region, days],
    ),
  ]);
  return { totals: totals[0], messages };
}
