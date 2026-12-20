import { privateEvidence, analyse, defaults, type Item } from "./model";
import { metrics } from "./views";
import { snapshot, bad } from "./store";
import { AppError } from "../security";
// A deliberately narrow projection. Never mirror thread links, names, addresses or draft copy.
export function tables(items: Item[], config = defaults) {
  const stamp = new Date().toISOString();
  const groups = new Map<string, Item[]>();
  for (const x of items)
    if (x.org) {
      if (!groups.has(x.org)) groups.set(x.org, []);
      groups.get(x.org)!.push(x);
    }
  const rows = items
    .filter((x) => x.kind === "organisation")
    .map((org) => analyse(org, groups.get(org.id) || [], config))
    .sort((a, b) => b.score - a.score);
  const table = (
    columns: string[],
    data: (string | number | undefined)[][],
  ) => [
    [...columns, "Refreshed UTC"],
    ...data.map((r) => [...r.map((x) => String(x ?? "")), stamp]),
  ];
  return {
    Overview: table(
      ["Identified records only", "Count"],
      Object.entries(metrics(rows)),
    ),
    Organisations: table(
      [
        "Organisation ID",
        "Organisation",
        "Country",
        "Region",
        "Industry",
        "Certification",
        "B Lab",
        "UK–Africa",
        "Employees",
        "Turnover band",
        "Website",
      ],
      rows.map(({ org: { id, data: d }, size }) => [
        id,
        d.name,
        d.country,
        d.region,
        d.industry,
        d.certification || "Uncertain",
        d.directory,
        d.africaCountries,
        size.employees,
        size.turnover,
        d.website,
      ]),
    ),
    Contacts: table(
      [
        "Role ID",
        "Organisation",
        "Title",
        "Seniority",
        "Email status",
        "Verified",
      ],
      rows.flatMap((o) =>
        o.people
          .filter((p) => !privateEvidence(p))
          .map((p) => [
            p.id,
            o.org.data.name,
            p.data.title,
            p.data.seniority,
            p.data.emailStatus,
            p.data.verified,
          ]),
      ),
    ),
    Relationships: table(
      [
        "Organisation ID",
        "Organisation",
        "Warm relationship",
        "Connected on LinkedIn",
      ],
      rows.map((o) => [
        o.org.id,
        o.org.data.name,
        o.warm ? "Yes" : "Unconfirmed",
        o.linked ? "Yes" : "Unconfirmed",
      ]),
    ),
    "Impact Reports": table(
      ["Report ID", "Organisation", "Title", "Link", "Review"],
      rows.flatMap((o) =>
        o.reports.map((r) => [
          r.id,
          o.org.data.name,
          r.data.name,
          r.data.url,
          r.data.reviewStatus || "Unreviewed",
        ]),
      ),
    ),
    "Outreach Triggers": table(
      [
        "Trigger ID",
        "Organisation",
        "Headline",
        "Published",
        "Expires",
        "Source",
      ],
      rows.flatMap((o) =>
        o.active.map((t) => [
          t.id,
          o.org.data.name,
          t.data.name,
          t.data.published,
          t.data.expires,
          t.data.url,
        ]),
      ),
    ),
    "Outreach Pipeline": table(
      [
        "Organisation ID",
        "Organisation",
        "Stage",
        "Opportunity",
        "Relationship",
        "Commercial",
        "Timeliness",
      ],
      rows.map((o) => [
        o.org.id,
        o.org.data.name,
        o.stage,
        o.score,
        o.relationship,
        o.commercial,
        o.timing,
      ]),
    ),
    "Research Progress": table(
      ["Organisation ID", "Organisation", "Priority", "Complete %", "Gaps"],
      rows.map((o) => [
        o.org.id,
        o.org.data.name,
        o.priority,
        o.completeness,
        o.gaps.join(", "),
      ]),
    ),
  };
}
export const sheetId = () => process.env.BI_SHEET_ID;
export async function sync() {
  const id = sheetId();
  if (
    !id ||
    !process.env.BI_SHEETS_REFRESH ||
    !process.env.BI_GOOGLE_CLIENT ||
    !process.env.BI_GOOGLE_SECRET
  )
    bad("Configure private Sheets access first");
  async function call(url: string, init: RequestInit) {
    const res = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok)
      throw new AppError(
        502,
        "Google Sheets refresh failed. Check permissions and tab names.",
      );
    return res.json();
  }
  const { access_token } = await call("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      refresh_token: process.env.BI_SHEETS_REFRESH!,
      client_id: process.env.BI_GOOGLE_CLIENT!,
      client_secret: process.env.BI_GOOGLE_SECRET!,
      grant_type: "refresh_token",
    }),
  });
  const headers = {
    Authorization: "Bearer " + access_token,
    "Content-Type": "application/json",
  };
  const drive = await call(
    "https://www.googleapis.com/drive/v3/files/" +
      id +
      "?fields=shared,permissions(role,type)",
    { headers },
  );
  if (
    drive.shared !== false ||
    drive.permissions?.length !== 1 ||
    drive.permissions[0].role !== "owner"
  )
    bad("Only owner-private sheets can be refreshed");
  const base = "https://sheets.googleapis.com/v4/spreadsheets/" + id;
  const { sheets } = await call(base + "?fields=sheets(properties)", {
    headers,
  });
  const page = await snapshot(null);
  if (!("items" in page) || !page.items) bad("Could not load records");
  const items = page.items!;
  let cursor = page.cursor;
  while (cursor) {
    const p = await snapshot(cursor);
    items.push(...p.items!);
    cursor = p.cursor;
  }
  const requests = Object.entries(tables(items, page.config)).flatMap(
    ([title, rows]) => {
      const props = sheets.find(
        (s: { properties: { title: string } }) => s.properties.title === title,
      )?.properties;
      if (!props) throw new AppError(409, "Missing tab " + title);
      const sheetId = props.sheetId;
      return [
        ...(rows.length > props.gridProperties.rowCount
          ? [
              {
                appendDimension: {
                  sheetId,
                  dimension: "ROWS",
                  length: rows.length - props.gridProperties.rowCount,
                },
              },
            ]
          : []),
        {
          updateCells: {
            range: { sheetId },
            fields: "userEnteredValue",
            rows: rows.map((r) => ({
              values: r.map((stringValue) => ({
                userEnteredValue: { stringValue },
              })),
            })),
          },
        },
        {
          setBasicFilter: {
            filter: {
              range: {
                sheetId,
                startRowIndex: 0,
                endRowIndex: Math.max(2, rows.length),
                startColumnIndex: 0,
                endColumnIndex: rows[0].length,
              },
            },
          },
        },
      ];
    },
  );
  await call(base + ":batchUpdate", {
    method: "POST",
    headers,
    body: JSON.stringify({ requests }),
  });
  return { message: "Private working view refreshed" };
}
