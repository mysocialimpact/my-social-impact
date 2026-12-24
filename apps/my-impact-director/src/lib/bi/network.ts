import Papa from "papaparse";
export type Contact = {
  name: string;
  company: string;
  title: string;
  url: string;
  email: string;
  connected: string;
  notice?: string;
  observed?: string;
  archiveDate?: string;
  confirmedByExport?: boolean;
  industry: string;
  location: string;
};
export type Connection = {
  id: string;
  data: Contact;
  org: string | null;
  person: string | null;
  method: string;
  imported: string;
};
export function readConnections(text: string): Contact[] {
  const r = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    delimiter: ",",
    skipEmptyLines: "greedy",
  });
  const i = r.data.findIndex((row) => {
    const headers = row.map((value) => value.trim());
    return ["First Name", "Last Name", "URL", "Connected On"].every((key) =>
      headers.includes(key),
    );
  });
  if (i < 0 || r.errors.length)
    throw Error(
      "Use the original English LinkedIn Connections.csv export, including its header.",
    );
  const headers = r.data[i].map((x) => x.trim());
  return r.data
    .slice(i + 1)
    .map((row) => {
      const get = (k: string) => row[headers.indexOf(k)]?.trim() || "";
      return {
        name: [get("First Name"), get("Last Name")].filter(Boolean).join(" "),
        company: get("Company"),
        title: get("Position"),
        url: get("URL"),
        email: get("Email Address"),
        connected: get("Connected On"),
        industry: get("Industry"),
        location: get("Location"),
      };
    })
    .filter((x) => x.name);
}
export const historicalConnection = (contact: Contact) =>
  Boolean(
    (contact.notice || contact.archiveDate) && !contact.confirmedByExport,
  );

export function retainConnectionDetails(incoming: Contact, existing: Contact) {
  const sameEmployer =
    !incoming.company || normal(incoming.company) === normal(existing.company);
  return {
    ...incoming,
    company: incoming.company || existing.company,
    title: incoming.title || (sameEmployer ? existing.title : ""),
    email: incoming.email || (sameEmployer ? existing.email : ""),
    connected: incoming.connected || existing.connected,
    industry: incoming.industry || (sameEmployer ? existing.industry : ""),
    location: incoming.location || (sameEmployer ? existing.location : ""),
    url: incoming.url || existing.url,
  };
}
export const normal = (s?: string) =>
  s
    ?.normalize("NFKC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]/gu, "") || "";
export const profileKey = (s?: string) =>
  s
    ?.match(/^https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/([^/?#]+)/i)?.[1]
    .toLowerCase() || "";
export const decision = (s?: string) =>
  /\b(chief|owner|ceo|founder|director|partner|head|president|sustainability|impact|ESG|managing|communications)\b/i.test(
    s || "",
  );
type Company = { id: string; data: Record<string, string> };
export function indexCompanies(orgs: Company[]) {
  const names = new Map<string, Set<string>>(),
    domains = new Map<string, Set<string>>();
  for (const { id, data: d } of orgs) {
    for (const k of [d.name, d.legalName, d.tradingName].map(normal))
      if (k) {
        if (!names.has(k)) names.set(k, new Set());
        names.get(k)!.add(id);
      }
    const k = d.domain?.split(":")[0];
    if (k) {
      if (!domains.has(k)) domains.set(k, new Set());
      domains.get(k)!.add(id);
    }
  }
  return (c: Contact) => {
    const n = normal(c.company);
    const match = names.get(n);
    if (!match || match.size !== 1 || n.length < 4) return;
    const id = [...match][0];
    const domain = domains.get(c.email.toLowerCase().split("@")[1]);
    if (domain && !domain.has(id)) return;
    return id;
  };
}
export const streams = [
  "Gmail",
  "LinkedIn",
  "Contacts",
  "Reports",
  "Company",
  "News",
] as const;
export type Stream = (typeof streams)[number];
export const states = [
  "Found",
  "Empty",
  "Partial",
  "Waiting",
  "Blocked",
] as const;
export type Status = (typeof states)[number];
export type Checks = Record<Stream, Status>;
export type EnrichmentState = {
  status?: string;
  checked?: string;
  running?: boolean;
  writes?: number;
};
export type Activity = {
  gmailScans?: Record<string, string>;
  enrichment?: Record<string, EnrichmentState>;
  checks: Record<string, Checks>;
  feed: {
    org: string;
    name: string;
    action: string;
    source?: string;
    at: string;
  }[];
  last: { stream: Stream; at: string }[];
  threads: number;
  connections: number;
};
export type Worklog = {
  stream: Stream;
  status: Status;
  checked?: string;
  detail: {
    source?: string;
    error?: string;
    enrichmentStatus?: string;
    peopleFound?: number;
    profileSearch?: string;
    relationshipCheck?: string;
    reportResearch?: string;
    steps?: string[];
    fields?: string[];
    failures?: { url: string; reason: string }[];
    pages?: string[];
    candidates?: string[];
    news?: string;
    references?: { name: string; links: string[] }[];
    nameSearch?: string;
    domains?: boolean;
    note?: string;
  };
};
export function health(warm: boolean, linked: boolean, s?: Checks) {
  if (linked) return "LinkedIn confirmed";
  if (warm) return "Relationship confirmed";
  if (s?.Gmail === "Blocked" || s?.LinkedIn === "Blocked")
    return "Research blocked";
  if (s?.Gmail === "Empty" && s?.LinkedIn === "Empty")
    return "No relationship found";
  return "Not yet assessed";
}
