# Relationship Explorer | Operating notes

Open [Founder Intelligence](https://www.myimpactdirector.com/founder/intelligence). Follow the [daily research contract and field dictionary](business-intelligence.md) for individual observations and follow-ups. The master lives in Postgres. Keep source workbooks private.

## Morning routine

1. Check the last catalogue run, replies, commitments and draft queue. Open Today’s Opportunities to review one suggestion at a time. Saving or dismissing a suggestion changes the founder’s list only. Apply a suppression for an objection.
2. Review **New B Corps**. A congratulations suggestion requires current certification and an exact first certification date during the past 30 days. Confirm against the linked profile and an official announcement before drafting. A new import, award or recertification alone does not qualify. A company without a contact route needs more research.
3. **Former B Corps** is for learning. Confirm the history before asking what they learned. Never presume why certification ended. A missing profile alone does not establish a change. Use the certification filter to investigate uncertain records.
4. Confirm meaningful replies as relationship events. An inbox match or an automated acknowledgement alone is insufficient. Review the exact evidence, permitted route and legal basis before any approval. No catalogue process prepares approved mail, sends messages or starts assessments.

## Research access

- In Settings issue a separate ordinary key per ongoing research job. Store it as MID_RESEARCH_KEY in a restricted runner secret. Use the ordinary GET and POST contract for daily work. Read every page before matching. Match using master UUID, B Lab ID and directory URL, then check registration, name and domain. Patch by UUID and current revision. Submit only sourced public fields. Keep private notes and correspondence in founder mode. Resolve conflicts without upgrading confidence artificially.
- Only for reconciliation, use **Issue catalogue key**. This adds access to POST /api/research/catalogue. Ordinary keys are denied. Revoke after import. The script targets production and reads the complete queue by default. Use Node 24, HTTPS and the same secret variable. Do not put tokens on the command line.
- The endpoint accepts up to 125 flat string dictionaries, 500,000 bytes and 60 calls/minute per key. The CLI uses 100 rows per transaction. A row requires name, country, directory, certification, checked, labSource and labId (optional only if Uncertain). See src/lib/bi/catalogue.ts for the allowlist. It accepts official profile URLs and the specified B Lab export. Preserve staged keys and the evidence trail. Protected rows, unmatched profiles or identity collisions require human review. Check for partial success before retrying. Repeating the same file is safe.
- The weekly server job runs Monday 05:30 UTC via Vercel and the existing CRON_SECRET. It checks both B Lab public datasets, imports new current UK and African identities, checks status changes and records counts in bi_runs. It uses no model calls. Platform compute, network and storage quotas still apply. The first scheduled run follows deployment. View run status in the dashboard. Resolve anomalies against both current exports and official profiles. Missing records are counted, never automatically marked former. Check export means inspect availability or schema. More than 250 changes requires reconciliation. The run timestamp tracks a full comparison. A record's checked date reflects the latest written observation. New entries need geographic enrichment before appearing on the map.

## Repeatable geographic reconciliation

Work in an access-controlled temporary directory outside Git. Export Organisations A through W as Organisations.csv with headings. Confirm the source column order against prepare.py. This process takes the public organisation fields and stable staging keys. Keep contact observations, private drafts and founder actions separate.

Download the public [B Lab certification data](https://analytics.bcorporation.net/public/dashboard/3c8f7399-16f5-4cc3-a86c-1f2f09159be8) as v1.csv and v2.csv and the [UK map](https://www.google.com/maps/d/viewer?mid=1-Y5-YdN4AhX9Q6p8URqyW7x1oYfBjNs) as uk.kmz. If their public export options change, stop and verify availability. The following commands use public downloads. Set APP to the absolute path of apps/my-impact-director. Install Shapely in an isolated Python 3 environment.

```sh
base=https://analytics.bcorporation.net/api/public/dashboard/3c8f7399-16f5-4cc3-a86c-1f2f09159be8/dashcard
curl -fsSL -d 'parameters=%5B%5D' "$base/531/card/863/csv" -o v1.csv
curl -fsSL -d 'parameters=%5B%5D' "$base/538/card/866/csv" -o v2.csv
curl -fsSL 'https://www.google.com/maps/d/u/0/kml?mid=1-Y5-YdN4AhX9Q6p8URqyW7x1oYfBjNs' -o uk.kmz
for file in cities500.zip admin1CodesASCII.txt admin2Codes.txt countryInfo.txt
do
  curl -fsSL "https://download.geonames.org/export/dump/$file" -o "$file"
done
curl -fsSL https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson -o adm.json
curl -fsSL https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson -o countries.geojson
python "$APP/scripts/catalogue/prepare.py" "$(date -u +%F)"
node "$APP/scripts/catalogue/import.mjs" prepared.jsonl
```

Check counts, dates, unmatched-map.csv, redirects, geography and any status discrepancies before applying. Run the following only for reviewed data.

```sh
node "$APP/scripts/catalogue/import.mjs" prepared.jsonl --apply
```

The CLI checks the returned UUID and certification against a complete fresh read and verifies that existing IDs have stayed stable. Only then update the staging status column by stable key. Remove temporary exports securely. Avoid retaining raw pins. The map uses town, administrative area or country representative points. Repeated pins contribute to mapCount. Check regional hints and older city data before local outreach. Boundaries are simplified [Natural Earth](https://www.naturalearthdata.com/) vectors. Town references use [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Both map rendering and boundaries are served locally.

## Storage and scoring

Apply migrations/20261226_intelligence_explorer.sql after the existing Business Intelligence migration. On bi_records, directory and labId have unique indices. catalogue records first source group, stagedKey and stagedFields trace workbook evidence, mapCount, mapArea and mapSource trace map matches, labSource and scoreDate identify the data and score period, latitude, longitude, place, precision and geoSource describe the approximate location. Managed source fields use confidence 90. Founder overrides and independent evidence are preserved. bi_tokens.catalogue defaults to false. bi_choices stores saved and dismissed UUIDs. bi_runs stores the catalogue status and totals. bi_capital records person, dimensions, score, reason, originating record and time.

Capital measures evidenced professional relationships. Each employment profile can contribute 0–100. Missing evidence is unknown. The headline sums assessed profiles, so a person with several roles may appear more than once. Organisation strength uses the strongest current profile. Strength adds up to 40, momentum and context up to 20 each, reliability up to 20 with deductions for missed commitments and overdue follow-ups. Drift deducts up to 20. Open an individual profile for the breakdown. Correct the underlying relationship events. The first observation is a baseline. Subsequent evidence changes and elapsed-time checks on opening the dashboard or running the weekly job create snapshots only when values change. There is no historical interpolation. Use Explore changes for deltas. Research depth, sending and draft volume never earn capital.
