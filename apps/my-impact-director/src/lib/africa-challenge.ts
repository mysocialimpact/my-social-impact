import {
  africanDirectoryCountries,
  directoryAliases,
} from "./challenge-regions";
import { database, type PoolClient } from "./db";
import { benchmark } from "./challenge-store";

// Match by the verified directory record, never by a page visit or an
// outreach tag. Keep names, domains and individual scores server-side.
export async function africanCatalogue(
  db: Pick<PoolClient, "query"> = database(),
) {
  const {
    rows: [row],
  } = await db.query<{
    identified: number;
    participating: number;
    checked: string | null;
    asOf: string;
  }>(
    `
 with catalogue as (
 select id::text id, lower(split_part(split_part(data->>'directory','/company/',2),'/',1)) profile,
 coalesce($2::jsonb->>(data->>'country'),data->>'country') country, data->>'checked' checked
 from director.bi_records
 where kind='organisation' and data->>'certification'='Certified'
 and data->>'country'=any($1::text[])
 and nullif(data->>'duplicateOf','') is null
 and coalesce(data->>'test','false')<>'true'
 and data->>'directory' ~ '^https://(www[.])?bcorporation[.]net/([a-z-]+/)?find-a-b-corp/company/[^/]+'
 ), participants as (
 select p.metadata->>'org' org,p.metadata->>'country' country from director.audit p
 join director.audit done on done.event_key='gbic-ready:'||p.resource_id
 where p.action='gbic-place' and p.metadata->>'region'='africa'
 and p.metadata->>'contribute'='true'
 )
 select count(distinct profile)::int identified,
 count(distinct profile) filter(where org is not null)::int participating,
 max(checked) checked, to_char(now() at time zone 'UTC','DD Mon YYYY') "asOf"
 from catalogue c left join participants p on p.org=c.id and p.country=c.country`,
    [africanDirectoryCountries, directoryAliases],
  );
  return row;
}
export async function africaProgress() {
  const [stats, catalogue] = await Promise.all([
    benchmark("africa"),
    africanCatalogue().catch(() => null),
  ]);
  return { ...stats, catalogue };
}
