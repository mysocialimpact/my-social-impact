import { load } from "cheerio";
import type { AnyNode } from "domhandler";
import { publicFetch, publicUrl } from "../public-fetch";
import { normal, profileKey } from "./network";
import type { Data } from "./model";

export type PublicPerson = { data: Data; source: string };
type WebsitePage = { url: string; html: string };
const teamPath =
  /(?:^|[\s/_-])(team|people|leadership|management|founders?|directors?|staff)(?:$|[\s/_-])/i;
const contactPath =
  /(?:^|[\s/_-])(contact|get-in-touch|locations?)(?:$|[\s/_-])/i;
const aboutPath = /(?:^|[\s/_-])(about|who-we-are|our-story)(?:$|[\s/_-])/i;
const evidencePath =
  /(?:^|[\s/_-])(impact|sustainability|esg|news|blog|reports?)(?:$|[\s/_-])/i;
const role =
  /\b(?:co[- ]?ceo|c[efmot]o|chief (?:executive|operating|financial|finance|impact|sustainability|commercial|marketing|technology|people|strategy) officer|co[- ]?founder|founder|owner|chair(?:man|woman|person)?|director|head of (?:impact|sustainability|esg|finance|operations)|(?:impact|sustainability|esg)(?:\s+[&a-z]+){0,3}\s+(?:lead|manager))\b/i;
const generic =
  /^(?:our |the |meet |about |contact |who |what |read |more |work |join |view |people |company |management |leadership )|(?:^| )team$/i;
const historical =
  /in loving memory|in memoriam|sadly passed away|retired from|no longer (?:actively|with)/i;
const personName =
  /^(?:\p{Lu}[\p{L}\p{M}'’.-]*)(?:\s+(?:\p{Lu}[\p{L}\p{M}'’.-]*|da|de|del|van|von|al|bin)){1,4}$/u;
const validEmail = /^[^\s@?]+@[^\s@?.]+(?:\.[^\s@?.]+)+$/;
const general =
  /^(?:info|enquir(?:y|ies)|inquiries|hello|contact|office|sales|support|reception|admin|team|connect|mail|general|service|customerservice|help|communications|marketing)(?:[.+_-]|@)/i;
const tidy = (value?: string) => (value || "").replace(/\s+/g, " ").trim();
const hostname = (url: string) => new URL(url).hostname.replace(/^www\./i, "");
const externalCompany = /(^|\.)linkedin\.com$/i;
const personRole = (value: string) => value.length < 100 && role.test(value);

function link(value: string, source: string) {
  try {
    return publicUrl(new URL(value, source).href);
  } catch {
    return undefined;
  }
}

function mail(value?: string) {
  const raw = (value || "")
    .replace(/^mailto:/i, "")
    .split("?")[0]
    .toLowerCase();
  return validEmail.test(raw) ? raw : "";
}

function telephone(value?: string) {
  const numeric = (value || "").replace(/^tel:/i, "").replace(/[^\d+]/g, "");
  return /^\+?\d{7,16}$/.test(numeric) ? numeric : "";
}

function linked(url?: string) {
  const profile = profileKey(url);
  return profile ? "https://www.linkedin.com/in/" + profile : "";
}

export function inspectWebsitePage({ url, html }: WebsitePage) {
  const $ = load(html);
  const organisation: Data = {};
  const people: PublicPerson[] = [];
  const pages = new Map<string, number>();
  const markers = new Set<string>();
  const pageKind = new URL(url).pathname;
  const description = tidy($("meta[name=description]").attr("content"));
  if (description.length >= 25 && description.length <= 600)
    organisation.description = description;
  function addPerson(name: string, title: string, proof: Data) {
    if (
      !personName.test(name) ||
      generic.test(name) ||
      role.test(name) ||
      !personRole(title)
    )
      return;
    const email = proof.email || "";
    const data: Data = {
      name,
      title,
      contactUrl: url,
      relevance: "Decision-maker",
    };
    if (proof.linkedin) data.linkedin = proof.linkedin;
    if (
      email &&
      !general.test(email) &&
      hostname("https://" + email.split("@")[1]) === hostname(url)
    )
      Object.assign(data, {
        email,
        emailSource: url,
        emailStatus: "Verified public",
      });
    if (proof.phone) data.phone = proof.phone;
    people.push({ data, source: url });
  }
  $("script[type='application/ld+json']").each((_, node) => {
    let value: unknown;
    try {
      value = JSON.parse($(node).text());
    } catch {
      return;
    }
    const visit = (entry: unknown, depth = 0) => {
      if (!entry || typeof entry !== "object" || depth > 6) return;
      if (Array.isArray(entry)) {
        entry.slice(0, 80).forEach((e) => visit(e, depth + 1));
        return;
      }
      const o = entry as Record<string, unknown>;
      const str = (v: unknown) => (typeof v === "string" ? tidy(v) : "");
      const types = [o["@type"]].flat().map(str);
      if (types.includes("Person"))
        addPerson(str(o.name), str(o.jobTitle), {
          linkedin: [o.sameAs].flat().map(str).map(linked).find(Boolean) || "",
          email: mail(str(o.email)),
          phone: telephone(str(o.telephone)),
        });
      if (
        types.some((t) =>
          /Organization|Corporation|LocalBusiness|ProfessionalService|Store/.test(
            t,
          ),
        )
      ) {
        if (general.test(mail(str(o.email))))
          organisation.businessEmail ||= mail(str(o.email));
        organisation.businessPhone ||= telephone(str(o.telephone));
        if (o.address && typeof o.address === "object") {
          const a = o.address as Record<string, unknown>;
          organisation.businessAddress ||= [
            a.streetAddress,
            a.addressLocality,
            a.addressRegion,
            a.postalCode,
          ]
            .map(str)
            .filter(Boolean)
            .join(", ");
        }
      }
      for (const k of [
        "@graph",
        "employee",
        "member",
        "founder",
        "mainEntity",
        "about",
      ])
        visit(o[k], depth + 1);
    };
    visit(value);
  });
  $("a[href]").each((_, a) => {
    const href = $(a).attr("href") || "";
    const label = tidy($(a).text());
    if (href.startsWith("mailto:")) {
      const value = mail(href);
      if (
        general.test(value) &&
        hostname("https://" + value.split("@")[1]) === hostname(url)
      )
        organisation.businessEmail ||= value;
    }
    if (
      href.startsWith("tel:") &&
      !$(a).closest("[class*='team-member'], [itemtype$='/Person']").length
    )
      organisation.businessPhone ||= telephone(href);
    const to = link(href, url);
    if (!to) return;
    if (
      externalCompany.test(to.hostname) &&
      /^\/company\/[^/]+\/?$/i.test(to.pathname)
    )
      organisation.linkedin ||=
        "https://www.linkedin.com" + to.pathname.replace(/\/$/, "");
    if (
      /maps|goo\.gl/i.test(to.hostname + to.pathname) &&
      /\d+\s+\p{L}.*(?:,|\b[A-Z]{1,2}\d{1,2}\w?\s+\d[A-Z]{2}\b)/u.test(label) &&
      label.length < 180
    )
      organisation.businessAddress ||= label;
    if (
      to.hostname === "find-and-update.company-information.service.gov.uk" &&
      /^\/company\/[a-z0-9]{8}\/?$/i.test(to.pathname)
    )
      organisation.registry ||= to.origin + to.pathname;
    if (
      (hostname(to.href) !== hostname(url) &&
        !hostname(to.href).endsWith("." + hostname(url))) ||
      /\.[a-z0-9]{2,6}$/i.test(to.pathname) ||
      to.search
    )
      return;
    const words = to.pathname + " " + label;
    const priority = teamPath.test(words)
      ? 0
      : contactPath.test(words)
        ? 1
        : aboutPath.test(words)
          ? 2
          : evidencePath.test(words)
            ? 3
            : -1;
    if (priority >= 0) pages.set(to.origin + to.pathname, priority);
  });
  const address = tidy($("address").first().text());
  if (
    !organisation.businessAddress &&
    address.length >= 12 &&
    address.length <= 200 &&
    /\d/.test(address)
  )
    organisation.businessAddress = address;
  if (/contact/i.test(pageKind)) markers.add("Contact");
  if (teamPath.test(pageKind)) markers.add("Leadership");
  if (aboutPath.test(pageKind)) markers.add("About");
  if (evidencePath.test(pageKind)) markers.add("Impact or news");
  if (pageKind === "/") markers.add("Homepage");

  const names =
    "[data-hs-cos-field='name_field'],[itemprop='name'],[class*='member-name'],[class*='team-name'],h1,h2,h3,h4,h5,h6,strong";
  const title =
    "[data-hs-cos-field='position_field'],[itemprop='jobTitle'],[class*='position'],[class*='job-title'],[class*='member-role'],p,h2,h3,h4,h5,h6,li,dd,small,span";
  if (
    !/\/(?:blog|news|insights)(?:\/|$)/i.test(pageKind) ||
    teamPath.test(pageKind)
  )
    $(names)
      .slice(0, 400)
      .each((_, node) => {
        const name = tidy($(node).text());
        if (!personName.test(name) || generic.test(name) || role.test(name))
          return;
        const boundaries: AnyNode[] = $(node).parents().slice(0, 5).toArray();
        for (const boundary of boundaries) {
          const card = $(boundary);
          if (historical.test(tidy(card.text()))) break;
          if (
            card.is("body,main,header,footer") ||
            tidy(card.text()).length > 3000
          )
            break;
          const hints = card
            .find(names)
            .toArray()
            .map((n) => tidy($(n).text()))
            .filter(
              (n) =>
                n !== name &&
                personName.test(n) &&
                !generic.test(n) &&
                !role.test(n),
            );
          if (hints.length) break;
          const job = card
            .find(title)
            .toArray()
            .map((n) => tidy($(n).text()))
            .find(personRole);
          if (!job) continue;
          const profile = card
            .find("a[href]")
            .toArray()
            .map((a) => linked($(a).attr("href")))
            .find(Boolean);
          const address = card
            .find("a[href^='mailto:']")
            .toArray()
            .map((a) => mail($(a).attr("href")))
            .find((e) => e && !general.test(e));
          const phone = telephone(
            card.find("a[href^='tel:']").first().attr("href"),
          );
          addPerson(name, job, {
            linkedin: profile || "",
            email: address || "",
            phone,
          });
          break;
        }
      });
  return { organisation, people, pages, markers };
}

export async function researchWebsite(website: string, timeout = 30_000) {
  const signal = AbortSignal.timeout(timeout);
  const visited = new Set<string>();
  const failures: { url: string; reason: string }[] = [];
  const findings: {
    url: string;
    result: ReturnType<typeof inspectWebsitePage>;
  }[] = [];
  async function read(url: string) {
    if (visited.has(url)) return;
    visited.add(url);
    try {
      const res = await publicFetch(
        url,
        2_500_000,
        0,
        true,
        AbortSignal.any([signal, AbortSignal.timeout(9_000)]),
      );
      if (res.status === 200 && /html/i.test(res.type)) {
        const result = inspectWebsitePage({
          url: res.url,
          html: res.bytes.toString(),
        });
        findings.push({ url: res.url, result });
        return result.pages;
      }
      failures.push({ url, reason: "HTTP " + res.status });
    } catch (error) {
      failures.push({
        url,
        reason:
          error instanceof Error
            ? error.message.slice(0, 160)
            : "Source unavailable",
      });
    }
  }
  const home = await read(website);
  if (home) {
    const selected = (pages: Map<string, number>, count: number) =>
      [...pages]
        .sort((a, b) => a[1] - b[1])
        .filter(([u]) => !visited.has(u))
        .slice(0, count)
        .map(([u]) => u);
    const first = await Promise.all(selected(home, 7).map(read));
    const deeper = new Map(first.flatMap((pages) => [...(pages || [])]));
    await Promise.all(selected(deeper, 4).map(read));
    if (!findings.some((page) => page.result.people.length)) {
      const origin = new URL(findings[0]?.url || website).origin;
      await Promise.all(
        ["our-team", "the-team", "leadership", "team"].map((path) =>
          read(origin + "/" + path),
        ),
      );
    }
  }
  const fields = new Map<string, { value: string; source: string }>();
  const people = new Map<string, PublicPerson>();
  const steps = new Set<string>();
  for (const { url, result } of findings) {
    for (const marker of result.markers) steps.add(marker);
    for (const [key, value] of Object.entries(result.organisation))
      if (value && !fields.has(key)) fields.set(key, { value, source: url });
    for (const person of result.people) {
      const key = normal(person.data.name);
      const previous = people.get(key);
      if (
        !previous ||
        Object.keys(person.data).length > Object.keys(previous.data).length
      )
        people.set(key, person);
    }
  }
  return {
    people: [...people.values()].slice(0, 24),
    fields,
    sources: findings.map((page) => page.url),
    failures,
    steps: [...steps],
  };
}
