import { useState } from "react";
import { frameworkNames, type Framework } from "@/lib/rubric";
import type { PaidReport, PurchasedReport } from "@/lib/paid-assessments";

type Copy = {
  report: PurchasedReport & { result: PaidReport; framework: Framework };
  organisation: string;
  title: string;
  plan: PaidReport["sections"];
};

// A portable, script-free edition. No session links, tracking or external files.
// Build text nodes so even untrusted PDF quotations can never become markup.
export function reportFile({ report, organisation, title, plan }: Copy) {
  const { result, scores, framework } = report;
  const name = frameworkNames[framework];
  const doc = document.implementation.createHTMLDocument(
    name + " · " + organisation,
  );
  doc.documentElement.lang = "en-GB";
  doc.head.insertAdjacentHTML(
    "afterbegin",
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">',
  );
  const css = doc.createElement("style");
  css.textContent = `
 @page{size:A4;margin:18mm}
 body{font:17px/1.55 system-ui,sans-serif;color:#0a1123;margin:auto;max-width:840px;padding:4%;overflow-wrap:anywhere}
 header{padding:5%;background:#0a1123;color:white;border-top:7px solid #ff622b}
 h1,h2,h3{line-height:1.14;letter-spacing:-.04em;break-after:avoid}h1{font-size:2.4em}h2{font-size:1.8em}
 header strong{display:block;color:#ff976c;font-size:2em}
 small{font-weight:700;letter-spacing:.07em}section{border-top:2px solid #ee5519;margin-top:2em}
 a{color:#94310b;font-weight:bold}li{padding:6px}article{border-top:1px solid #c5cbd2;margin-top:1em}
 blockquote,aside{padding:1em;margin:1em 0;background:#f7f4ec;border-left:3px solid #ff622b}
 blockquote{font:1em/1.5 Georgia,serif;white-space:pre-line}summary{cursor:pointer;color:#8a300c;font-weight:bold}
 @media print{body{padding:0;font-size:10pt}header{background:white;color:#0a1123;padding:0}header strong{color:#ab3909}section{break-before:page}p,blockquote,aside{orphans:3;widows:3}a{text-decoration:none}details::details-content{display:block;content-visibility:visible}}
 `;
  doc.head.append(css);
  function add<K extends keyof HTMLElementTagNameMap>(
    parent: HTMLElement,
    tag: K,
    text = "",
  ) {
    const node = doc.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  const h = add(doc.body, "header");
  add(h, "small", "MY IMPACT DIRECTOR  /  ULTIMATE AI  /  PRIVATE");
  add(h, "h1", name);
  add(h, "p", [organisation, title].filter(Boolean).join(" · "));
  add(
    h,
    "strong",
    scores?.overall == null
      ? "Overall score withheld"
      : scores.overall + " / 100",
  );
  add(h, "p", result.summary);
  if (scores)
    add(
      doc.body,
      "p",
      scores.coverage +
        " of " +
        scores.total +
        " criteria scored. " +
        scores.explanation,
    );
  if (result.strength) add(doc.body, "aside", "Strength · " + result.strength);
  if (result.weakness)
    add(doc.body, "aside", "Where to focus · " + result.weakness);
  add(doc.body, "h2", "Your improvement plan");
  const list = add(doc.body, "ol");
  for (const [i, s] of plan.entries()) {
    const grade = scores?.principles.find((p) => p.name === s.principle);
    const label =
      s.principle +
      " · " +
      (grade?.score == null ? "Unscored" : grade.score + " / " + grade.maximum);
    const li = add(list, "li");
    add(li, "a", label).href = "#area-" + i;
    add(li, "div", s.action);
    const section = add(doc.body, "section");
    section.id = "area-" + i;
    add(section, "h2", label);
    add(section, "p", s.finding);
    add(section, "aside", s.action);
    if (s.example) add(section, "p", "Suggested example · " + s.example);
    add(section, "p", s.uncertainty);
    if (s.challenge) add(section, "p", s.challenge);
    for (const c of s.criteria ?? []) {
      const row = add(section, "article");
      add(
        row,
        "h3",
        c.question +
          " · " +
          (c.score == null
            ? c.status === "not_applicable"
              ? "Not applicable"
              : "Insufficient evidence"
            : c.score + "/4"),
      );
      add(row, "p", c.rationale);
      if (c.limitation) add(row, "p", c.limitation);
      if (c.anchorReason) add(row, "p", c.anchorReason);
      if (c.improvement) add(row, "aside", c.improvement);
      if (c.visualPages.length)
        add(row, "p", "Inspected PDF pages · " + c.visualPages.join(", "));
      if (c.evidence.length) {
        const evidence = add(row, "details");
        evidence.open = true;
        add(evidence, "summary", "Source evidence");
        for (const e of c.evidence)
          add(evidence, "blockquote", "PDF page " + e.page + "\n" + e.quote);
      }
    }
  }
  if (result.designAudit) {
    const audit = add(doc.body, "section");
    add(audit, "h2", "Visual evidence");
    add(audit, "p", result.designAudit.editorial.verdict);
    add(audit, "p", result.designAudit.editorial.scoreExplanation);
    add(audit, "h3", "Reader test");
    for (const answer of Object.values(
      result.designAudit.editorial.readerTest ?? {},
    )) {
      add(
        audit,
        "p",
        (answer.page ? "PDF page " + answer.page + " · " : "") +
          (answer.access === "easy"
            ? "Easy to find"
            : answer.access === "effortful"
              ? "Takes some effort"
              : "Not found") +
          " · " +
          answer.finding,
      );
    }
    for (const o of result.designAudit.observations)
      add(audit, "p", "Page " + o.page + " · " + o.description);
  }
  add(
    doc.body,
    "footer",
    "My Impact Director · AI assessment of the supplied report. This is not independent assurance.",
  );
  return "<!doctype html>" + doc.documentElement.outerHTML;
}
export function ReportDownload(props: Copy) {
  const [status, set] = useState("");
  function save() {
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([reportFile(props)], { type: "text/html;charset=utf-8" }),
      );
      a.download =
        (
          props.organisation +
          "-" +
          frameworkNames[props.report.framework]
        ).replace(/[^a-z0-9]+/gi, "-") + ".html";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      set(
        "Download requested. Open the file in your browser to read offline or print.",
      );
    } catch {
      set(
        "We couldn’t prepare the file. Try downloading again or contact us for help.",
      );
    }
  }
  return (
    <div className="ur-export">
      <button onClick={save} type="button">
        Download report · HTML ↓
      </button>
      <small role="status">
        {status || "Read offline, including evidence and actions."}
      </small>
    </div>
  );
}
