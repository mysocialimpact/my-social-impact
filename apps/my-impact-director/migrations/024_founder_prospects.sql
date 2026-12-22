BEGIN;
-- Organisation prospects are distinct from customer accounts, verified memberships
-- and inbound enquiries. Operational records are populated privately.
CREATE TABLE IF NOT EXISTS director.founder_prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  segment text NOT NULL,
  organisation text NOT NULL,
  geography text NOT NULL CHECK (geography IN ('UK', 'Uganda')),
  funder_type text NOT NULL,
  priority smallint NOT NULL CHECK (priority BETWEEN 1 AND 3),
  rationale text NOT NULL,
  contact_url text NOT NULL CHECK (contact_url ~ '^https://'),
  source_url text NOT NULL CHECK (source_url ~ '^https://'),
  additional_sources text[] NOT NULL DEFAULT '{}',
  next_step text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  UNIQUE (segment, organisation)
);
REVOKE ALL ON director.founder_prospects FROM PUBLIC;
COMMIT;
