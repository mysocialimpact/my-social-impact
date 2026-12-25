create table if not exists director.challenge_outreach_email (
  token uuid primary key default gen_random_uuid(),
  region text not null check (region in ('uk', 'africa')),
  recipient_label text not null check (length(btrim(recipient_label)) between 1 and 240),
  gmail_draft_id text not null unique,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  gmail_message_id text unique,
  open_consent_at timestamptz,
  open_consent_source text,
  first_open_at timestamptz,
  first_visit_at timestamptz,
  check ((sent_at is null) = (gmail_message_id is null)),
  check ((open_consent_at is null and open_consent_source is null)
    or (open_consent_at is not null and coalesce(length(btrim(open_consent_source)), 0) > 0))
);

create index if not exists challenge_outreach_email_region_created
  on director.challenge_outreach_email(region, created_at desc);
