// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
export const TERMS_VERSION = "2026-12-04";
export const DEPOSIT = 5000;
export const NORMAL_PRICE = 50000;
export const DISCOUNTED_PRICE = 25000;

const pounds = (minor: number) => `£${minor / 100}`;
const deposit = pounds(DEPOSIT);
const standard = pounds(NORMAL_PRICE);
const discounted = pounds(DISCOUNTED_PRICE);
// The earlier November campaign keeps its own codes, dates and reservation rules.
export const UK_PROJECT_CATEGORIES = [
  { label: "Charity", code: "CHARITY50" },
  { label: "NGO", code: "NGO" },
  { label: "Social enterprise", code: "SOCIAL50" },
  { label: "B Corp", code: "BCORP50" },
  { label: "Startup", code: "STARTUP50" },
  { label: "Creative", code: "CREATIVE" },
] as const;
export const ukProjectCategory = (code: string) =>
  UK_PROJECT_CATEGORIES.find(
    (category) => category.code === code.trim().toUpperCase(),
  );
const eligibility = `Charities, NGOs, social enterprises, B Corps, startups and creatives qualify for the ${discounted} UK project price. Choose your category at booking.`;
const prices = `${standard} standard or ${discounted} for an eligible project. The ${deposit} kickoff payment counts towards the agreed total.`;
const satisfaction = `You pay the balance only when you’re happy with the result. If you’re unhappy, ${deposit} is all you pay for the agreed project.`;

const firstLook =
  "We agree the scope in a 30-minute creative kickoff and aim to show you something tangible within hours.";
const revisions =
  "Two rounds of revisions are included. Take the time you need to try it, consult colleagues and send feedback.";
export const UK_PROJECT_TERMS = {
  deposit,
  standard,
  discounted,
  standardBalance: pounds(NORMAL_PRICE - DEPOSIT),
  discountedBalance: pounds(DISCOUNTED_PRICE - DEPOSIT),
  prices,
  eligibility,
  satisfaction,
  firstLook,
  revisions,
  workingTogether: `${firstLook} ${revisions} Taking longer to consider the agreed work adds no fee. We agree a price for additional scope before starting it.`,
  thirdPartyCosts:
    "We explain domain, hosting, subscription and other third-party costs and agree them with you before work begins.",
  invitations:
    "A valid promotional or personal invitation may specify a different price. Only one code applies. The booking shows your total, deposit and balance before payment.",
  summary: `${prices} ${eligibility} ${satisfaction}`,
} as const;
export const UK_ZONE = "Europe/London";
export function ukParts(value: string | Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: UK_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (key: string) => parts.find((p) => p.type === key)?.value || "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: get("weekday"),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Offer week is the UK Monday–Sunday containing the kickoff meeting. */
export function projectWeek(value: string | Date) {
  const local = ukParts(value);
  const date = new Date(`${local.date}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

export const money = (minor: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 2,
  }).format(minor / 100);

export const COMMUNITY_CODES = ["CHARITY", "BCORP", "SOCIAL"] as const;
export const NOVEMBER_CODES = [...COMMUNITY_CODES, "STARTUP"] as const;
export const NOVEMBER_START = Date.parse("2026-11-01T00:00:00Z");
export const NOVEMBER_END = Date.parse("2026-12-01T00:00:00Z");
export const isNovemberCode = (code: string) =>
  NOVEMBER_CODES.some((value) => value === code.toUpperCase());
export const requiresCategoryConfirmation = (code: string) =>
  Boolean(ukProjectCategory(code)) || isNovemberCode(code);
