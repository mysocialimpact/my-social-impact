import {
  accessibleImpactReport,
  reportAccess,
  reportFormats,
  reportVerification,
  reportYear,
  uniqueReports,
} from "./reports";
import { capital } from "./capital";
export const africa =
  "Algeria|Angola|Benin|Botswana|Burkina Faso|Burundi|Cabo Verde|Cameroon|Central African Republic|Chad|Comoros|Congo|Cote D Ivoire|Ivory Coast|Democratic Republic of the Congo|Djibouti|Egypt|Equatorial Guinea|Eritrea|Eswatini|Ethiopia|Gabon|Gambia|Ghana|Guinea|Guinea-Bissau|Kenya|Lesotho|Liberia|Libya|Madagascar|Malawi|Mali|Mauritania|Mauritius|Morocco|Mozambique|Namibia|Niger|Nigeria|Rwanda|Sao Tome and Principe|Senegal|Seychelles|Sierra Leone|Somalia|South Africa|South Sudan|Sudan|Tanzania|Togo|Tunisia|Uganda|Zambia|Zimbabwe".split(
    "|",
  );
export type Data = Record<string, string>;
export type Item = {
  id: string;
  kind: string;
  org?: string;
  person?: string;
  data: Data;
  revision: number;
  created: string;
  updated: string;
  evidence: Record<string, { source: string; confidence: number; at: string }>;
  blocked?: boolean;
};
export const regions =
  "South West|South East|London|East of England|East Midlands|West Midlands|North West|North East|Yorkshire and the Humber|Wales|Scotland|Northern Ireland";
export const priorities = [
  "East Africa",
  "South West",
  "UK–Africa",
  "Warm",
  "Contact gaps",
  "United Kingdom",
  "Global",
];
export const defaults = {
  relationship: 45,
  commercial: 25,
  timing: 30,
  priorities,
  retention: 365,
};
export const east = [
  "Uganda",
  "Kenya",
  "Tanzania",
  "Rwanda",
  "Ethiopia",
  "Burundi",
  "South Sudan",
];
export const bands = ["1–9", "10–49", "50–249", "250–999", "1,000+", "Unknown"];
export const money = [
  "Under £1m",
  "£1–5m",
  "£5–10m",
  "£10–50m",
  "£50–100m",
  "£100m+",
  "Unknown",
];
export const stages =
  "Identified|Researching|Ready for outreach|Contacted|Replied|Meeting arranged|Opportunity|Customer|Not currently interested|Do not contact";
const certainty = "Confirmed|Estimate|Unavailable";
export const fields: Record<string, string> = {
  organisation:
    "name tradingName legalName categories description industry sector website linkedin social headquarters country operations region county town africaCountries connection certification directory certifiedSince score previousScores recertification communities checked registration registry companyStatus incorporated directors ownership accounts accountsUrl turnover profit employees currency period yearEnd size turnoverStatus profitStatus employeesStatus rateToGBP conversionDate methodology impactTeam commitments maturity need value businessEmail businessPhone businessAddress contactUrl",
  person:
    "name title seniority relevance linkedin email emailStatus emailSource phone whatsapp contactUrl verified ended",
  report:
    "name url originalUrl type format period published verification verified accessibility frequency methodology fingerprint duplicateOf outreachStatus imagePages pageCount fileBytes",
  trigger:
    "name url category published relevance opener read urgency expires used",
  progress: "name status blocker nextAction researchCostGBP",
  relationship:
    "name type hold linkedinStatus shared thread lastContact nextAction stage followUp outcome revenueGBP outreachCostGBP",
  policy:
    "proposition subscriber basis consent consentEmail permission retainUntil snoozeUntil",
  draft: "subject body followUp",
};
export const options: Data = {
  region: regions,
  certification: "Certified|Former|Uncertain",
  employeesStatus: certainty,
  profitStatus: certainty,
  turnoverStatus: certainty,
  emailStatus:
    "Verified public|Unverified|Inferred|Correspondence|LinkedIn export",
  linkedinStatus: "Connected|Historical|Not connected|Unknown",
  relevance: "Decision-maker|Influencer|Other",
  urgency: "High|Medium|Low",
  read: "Yes",
  used: "Yes|No",
  status: "Researching|Blocked|Complete",
  type: "",
  format: reportFormats.join("|"),
  verification: reportVerification.join("|"),
  accessibility: reportAccess.join("|"),
  stage: stages,
  subscriber: "Corporate|Individual|Unknown",
  permission: "Reviewed",
  need: "High|Medium|Low",
  value: "High|Medium|Low",
};
export const dates =
  "checked recertification incorporated conversionDate verified ended published expires lastContact followUp retainUntil snoozeUntil".split(
    " ",
  );
export const links =
  "website linkedin directory registry accountsUrl emailSource url originalUrl contactUrl thread".split(
    " ",
  );
export const numbers =
  "employees turnover profit rateToGBP score revenueGBP outreachCostGBP researchCostGBP".split(
    " ",
  );
export const label = (s: string) =>
  s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
export const usable = (p: Item) =>
  !!(
    p.data.email &&
    p.data.emailStatus === "Verified public" &&
    p.data.emailSource &&
    p.data.verified &&
    !p.blocked &&
    !p.data.ended
  );
export const route = (p: Item) =>
  usable(p) || !!(p.data.contactUrl || p.data.phone || p.data.whatsapp);
export function sizes(d: Data) {
  const e = d.employeesStatus === "Unavailable" ? NaN : Number(d.employees);
  const v =
    d.turnoverStatus === "Unavailable"
      ? NaN
      : Number(d.turnover) *
        (d.currency === "GBP"
          ? 1
          : d.conversionDate
            ? Number(d.rateToGBP)
            : NaN);
  return {
    employees:
      e > 0
        ? bands[[10, 50, 250, 1000, Infinity].findIndex((x) => e < x)]
        : e === 0
          ? "0"
          : "Unknown",
    turnover:
      v >= 0
        ? money[[1, 5, 10, 50, 100, Infinity].findIndex((x) => v < x * 1e6)]
        : "Unknown",
  };
}
export function analyse(
  org: Item,
  children: Item[],
  config = defaults,
  now = Date.now(),
) {
  const d = org.data,
    of = (kind: string) => children.filter((x) => x.kind === kind);
  const rel = of("relationship").sort((a, b) =>
    (b.data.lastContact || b.created).localeCompare(
      a.data.lastContact || a.created,
    ),
  );
  const latest: Data = {
      ...rel[0]?.data,
      lastContact: rel.find((x) => x.data.lastContact)?.data.lastContact || "",
      stage: rel.find((x) => x.data.stage)?.data.stage || "",
    },
    policy = of("policy")[0]?.data || {},
    reports = uniqueReports(of("report")),
    verifiedReports = reports.filter((r) => accessibleImpactReport(r.data));
  const connected = (id?: string) => linkedin(rel, id) === "Connected";
  const rank = (p: Item) =>
    Number(usable(p)) * 8 +
    Number(route(p)) * 4 +
    Number(p.data.relevance === "Decision-maker") * 2 +
    Number(connected(p.id));
  const people = of("person")
      .filter((p) => !p.data.ended && !p.blocked)
      .sort((a, b) => rank(b) - rank(a)),
    person = people[0];
  const linked = people.some((p) => connected(p.id)),
    email = people.some(usable),
    known = (type: string) => rel.some((r) => r.data.type === type);
  const sent = of("draft").filter((r) => r.data.sent),
    reply = sent.some((r) => r.data.replied);
  const reached = (stage: string) => rel.some((r) => r.data.stage === stage);
  const contacted = !!sent.length || reached("Contacted"),
    replied = reply || reached("Replied"),
    meeting = reached("Meeting arranged"),
    customer = reached("Customer");
  const warm =
    linked ||
    known("Existing") ||
    known("Mutual correspondence") ||
    known("Introduction") ||
    known("Meeting") ||
    known("Interest") ||
    replied ||
    meeting ||
    customer;
  const day = 86400000,
    today = new Date(now).toISOString().slice(0, 10);
  const due = [
    ...rel.slice(0, 1),
    ...sent.filter(
      (r) => !r.data.replied && !rel.some((l) => l.created > r.data.sent),
    ),
  ].some((r) => r.data.followUp && r.data.followUp <= today);
  const active = of("trigger").filter(
    (t) =>
      t.data.used !== "Yes" &&
      t.data.expires >= today &&
      t.data.published <= today,
  );
  const heat = (t: Item) =>
    Math.round(
      ({ High: 100, Medium: 70, Low: 40 }[t.data.urgency] || 30) *
        Math.max(
          0.15,
          1 -
            (now - Date.parse(t.data.published)) /
              Math.max(
                day,
                Date.parse(t.data.expires) - Date.parse(t.data.published) + day,
              ),
        ),
    );
  const trigger = active.sort((a, b) => heat(b) - heat(a))[0];
  const africa = !!(d.africaCountries && d.connection),
    ea = east.includes(d.country),
    sw = d.region === "South West",
    size = sizes(d);
  if (size.employees === "Unknown" && d.size) {
    const band = d.size.replace("-", "–").replace("1000+", "1,000+");
    if (bands.includes(band) || band === "0") size.employees = band;
  }
  const proposition =
    policy.proposition ||
    (/investor|funder|foundation/i.test(d.categories)
      ? "review impact reporting across your portfolio"
      : {
          "1–9": "make specialist impact advice affordable",
          "10–49": "extend your team’s impact capacity",
          "50–249": "strengthen your existing impact practice",
          "250–999": "independently benchmark your reporting",
          "1,000+": "provide specialist independent review",
        }[size.employees] ||
        "identify the strongest evidence for your impact claims");
  const milestone =
    d.recertification >= today &&
    Date.parse(d.recertification) - now < 60 * day;
  const recent = (s: string) =>
    Date.parse(s) <= now && now - Date.parse(s) < 30 * day;
  const recentReport = verifiedReports.some((r) => recent(r.data.published));
  const recentlyCertified =
    d.certification === "Certified" &&
    /^\d{4}-\d{2}-\d{2}$/.test(d.certifiedSince) &&
    recent(d.certifiedSince);
  const individual = of("person").map((p) => ({
    p,
    ...capital(
      children.filter((x) => x.person === p.id),
      now,
    ),
  }));
  const strongest = individual
    .filter((x) => !x.p.data.ended && x.score !== null)
    .sort((a, b) => b.score! - a.score!)[0];
  const capitalScore = strongest?.score ?? null;
  const factors = {
    relationship: {
      ["Strongest current relationship · " +
      (strongest?.p.data.name || "Unknown")]: capitalScore ?? 0,
    },
    commercial: {
      "Priority geography": ea || sw ? 18 : 0,
      "UK–Africa": africa ? 20 : 0,
      Certified: d.certification === "Certified" ? 10 : 0,
      "Impact reports": verifiedReports.length ? 12 : 0,
      "Current reporting": verifiedReports.some(
        (r) => +reportYear(r.data) >= +today.slice(0, 4) - 1,
      )
        ? 5
        : 0,
      "Decision-maker": people.some(
        (p) => p.data.relevance === "Decision-maker",
      )
        ? 10
        : 0,
      "Verified email": email ? 10 : 0,
      "Team fit":
        size.employees !== "Unknown" && Number(d.employees) > 0 ? 5 : 0,
      "Impact need": d.need === "High" ? 15 : d.need === "Medium" ? 8 : 0,
      "Commercial value":
        d.value === "High" ? 10 : d.value === "Medium" ? 5 : 0,
    },
    timing: {
      "First certification in 30 days": recentlyCertified ? 85 : 0,
      ["News · " + (trigger?.data.name || "None")]: trigger ? heat(trigger) : 0,
      "Follow-up due": due ? 85 : 0,
      "Recent report": recentReport ? 70 : 0,
      Recertification: milestone ? 60 : 0,
      "Reply to address":
        (reply && latest.stage !== "Meeting arranged" && !customer) ||
        latest.stage === "Replied"
          ? 80
          : 0,
    },
  };
  const total = (x: Record<string, number>) =>
    Math.min(
      100,
      Object.values(x).reduce((s, v) => s + v, 0),
    );
  const relationship = total(factors.relationship),
    commercial = total(factors.commercial),
    timing = total(factors.timing);
  const score = Math.round(
    (relationship * config.relationship +
      commercial * config.commercial +
      timing * config.timing) /
      (config.relationship + config.commercial + config.timing),
  );
  const gaps = [
    !d.website && "Website",
    !d.country && "Location",
    !d.industry && "Industry",
    !people.length && "Current contact",
    !people.some(route) && "Business route",
    !people.some((p) => p.data.verified && route(p)) && "Verify route",
    !d.checked && "Certification check",
  ].filter(Boolean);
  const held = rel.some((x) => x.data.hold);
  const ready =
    !held &&
    !org.blocked &&
    email &&
    (!policy.retainUntil || policy.retainUntil >= today) &&
    policy.permission === "Reviewed" &&
    !!policy.basis &&
    (policy.subscriber === "Corporate" ||
      (policy.subscriber === "Individual" &&
        !!policy.consent &&
        people.some(
          (p) =>
            usable(p) && p.data.email === policy.consentEmail?.toLowerCase(),
        ))) &&
    !["Not currently interested", "Do not contact"].includes(latest.stage);
  const priority = config.priorities.find(
    (p) =>
      ({
        "East Africa": ea,
        "South West": sw,
        "UK–Africa": africa,
        Warm: warm,
        "Contact gaps": !email && commercial >= 20,
        "United Kingdom": d.country === "United Kingdom",
        Global: true,
      })[p],
  );
  const next =
    held ||
    ["Not currently interested", "Do not contact"].includes(latest.stage)
      ? "Monitor only"
      : org.blocked
        ? "Do not contact"
        : latest.nextAction ||
          (recentlyCertified
            ? "Review a congratulations note"
            : d.certification === "Former"
              ? "Explore what changed and what they learned"
              : "") ||
          (due
            ? "Follow up"
            : !people.some(route)
              ? "Find a business contact route"
              : !email
                ? "Verify a professional email"
                : !ready
                  ? "Review permission to contact"
                  : "Prepare an introduction");
  const stage = org.blocked
    ? "Do not contact"
    : of("draft").find((x) => !x.data.sent)?.data.stage ||
      latest.stage ||
      (reply ? "Replied" : sent.length ? "Contacted" : "") ||
      (ready ? "Ready for outreach" : "Identified");
  return {
    org,
    individual,
    capitalScore,
    held,
    recentlyCertified,
    children,
    rel,
    latest,
    people,
    person,
    linked,
    email,
    contacted,
    replied,
    meeting,
    customer,
    warm: warm || individual.some((x) => x.score !== null),
    due,
    active,
    trigger,
    africa,
    ea,
    sw,
    size,
    proposition,
    recentReport,
    reports,
    factors,
    relationship,
    commercial,
    timing,
    score,
    gaps,
    completeness: Math.round(((7 - gaps.length) * 100) / 7),
    ready,
    priority,
    next,
    stage,
    policy,
  };
}
export type Opportunity = ReturnType<typeof analyse>;
export function certificationPrompt(o: Opportunity) {
  const name = o.org.data.name;
  if (o.recentlyCertified)
    return (
      "Congratulations on " +
      name +
      "’s B Corp certification. Which part of the process has been most useful to your team so far?"
    );
  if (o.org.data.certification === "Former")
    return (
      "I’m interested in how organisations’ impact practices evolve after B Corp certification. Would you be open to sharing what changed for your team at " +
      name +
      " and what you learned along the way?"
    );
  return "";
}
export function introduction(o: Opportunity, p: Item) {
  const prompt = certificationPrompt(o);
  if (prompt)
    return {
      subject: o.recentlyCertified
        ? "Congratulations on your B Corp certification"
        : "Learning from " + o.org.data.name + "’s B Corp experience",
      body:
        "Hi " +
        p.data.name.split(" ")[0] +
        ",\n\n" +
        prompt +
        "\n\nMarcus Warry\nThe Ideas Shed · My Impact Director\nIf you’d prefer no further messages, please reply to let me know.",
    };

  const hook = o.active.find(
    (t) => t.data.read === "Yes" && (!t.person || t.person === p.id),
  )?.data.opener;
  const report = o.reports.find((r) => accessibleImpactReport(r.data));
  const reference = report
    ? "I came across " +
      report.data.name +
      (report.data.period ? " (" + report.data.period + ")" : "") +
      "."
    : "";
  return {
    subject: "Impact reporting at " + o.org.data.name,
    body:
      "Hi " +
      p.data.name.split(" ")[0] +
      ",\n\n" +
      (hook || reference) +
      "\n\nWould a short conversation about how My Impact Director could help " +
      o.proposition +
      " be useful?\n\nMarcus Warry\nThe Ideas Shed · My Impact Director\nIf you’d prefer no further messages, please reply to let me know.",
  };
}

// Older founder imports can predate the explicit privacy marker.
export function privateEvidence(x: Item) {
  return (
    !!x.data.privateContact ||
    ["LinkedIn export", "Correspondence"].includes(x.data.emailStatus) ||
    Object.values(x.data).some(
      (v) => typeof v === "string" && /https?:\/\/mail\.google\.com\//i.test(v),
    ) ||
    Object.values(x.evidence || {}).some((e) =>
      /https?:\/\/mail\.google\.com\//i.test(e.source),
    )
  );
}
export function linkedin(events: Item[], person?: string) {
  return (
    events
      .filter(
        (x) =>
          x.person === person &&
          x.data.linkedinStatus &&
          x.data.linkedinStatus !== "Unknown",
      )
      .sort((a, b) => String(b.created).localeCompare(String(a.created)))[0]
      ?.data.linkedinStatus || "Unknown"
  );
}
export function channel(o: Opportunity, p?: Item) {
  const history =
    p &&
    o.rel.find((x) => x.person === p.id && x.data.professionalEmail)?.data
      .professionalEmail;
  if (p && usable(p))
    return { email: p.data.email, label: "Verified public", direct: true };
  if (history)
    return { email: history, label: "Previous correspondence", direct: true };
  if (p?.data.email)
    return {
      email: p.data.email,
      label: p.data.emailStatus || "Unverified",
      direct: false,
    };
  if (o.org.data.businessEmail)
    return {
      email: o.org.data.businessEmail,
      label: "General inbox",
      direct: false,
    };
  return {
    email: "",
    label:
      o.org.data.contactUrl || (p && route(p))
        ? "Alternative route"
        : "No email recorded",
    direct: false,
  };
}
