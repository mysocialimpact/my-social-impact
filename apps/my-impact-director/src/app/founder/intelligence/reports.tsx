import type { Data, Item, Opportunity } from "@/lib/bi/model";
import {
  readyReport,
  reportFormats,
  reportSource,
  reportType,
  reportTypes,
  reviewReadiness,
  verifiedReport,
} from "@/lib/bi/reports";

export function PublicationRecords({
  organisation,
  act,
  editor,
  draft,
  expanded = false,
}: {
  organisation: Opportunity;
  act?: (action: string, item?: Item, value?: unknown) => void;
  editor?: (kind: string, org?: string, item?: Item) => void;
  draft?: (o: Opportunity, person?: Item, initial?: Data) => void;
  expanded?: boolean;
}) {
  const { reports, org, person } = organisation;
  if (!reports.length) return <small>No sources recorded</small>;
  return (
    <details open={expanded || undefined}>
      <summary>{reports.length} found</summary>
      {reports.map((item) => {
        const d = item.data;
        const type = reportType(d);
        const readiness = reviewReadiness(d);
        const canRun = readyReport(d) && type !== reportTypes[2];
        return (
          <div className="workreport" key={item.id}>
            <strong>{d.name}</strong>
            <p>
              {d.period || "Reporting period unknown"} · {type} ·{" "}
              {reportFormats.find((format) => format === d.format) ||
                "Format unknown"}
            </p>
            <p>
              {verifiedReport(d) ? "Verified " + d.verified : "Unverified"} ·{" "}
              {d.accessibility || "Access unknown"} · {readiness}
            </p>
            {d.published && <small>Published {d.published}</small>}
            {type === reportTypes[2] && (
              <p>
                Statutory reporting. Use charity-specific review context and
                keep results separate from dedicated impact report benchmarks.
              </p>
            )}
            {expanded && d.methodology && <p>{d.methodology}</p>}
            {expanded && d.imagePages && (
              <details>
                <summary>Open report pages in order</summary>
                <ol>
                  {d.imagePages.split(/\r?\n/).map((page, index) => (
                    <li key={page}>
                      <a href={page} target="_blank" rel="noreferrer">
                        Page {index + 1} ↗
                      </a>
                    </li>
                  ))}
                </ol>
              </details>
            )}
            {expanded && d.outreachStatus && (
              <p>Outreach · {d.outreachStatus}</p>
            )}
            {d.reviewId && (
              <p>
                {["claims", "excellence", "report"]
                  .filter((key) => d[key])
                  .map((key) => key + " " + d[key])
                  .join(" · ")}
              </p>
            )}
            <div className="bi-row">
              {reportSource(d) && (
                <a href={reportSource(d)} target="_blank" rel="noreferrer">
                  {d.originalUrl
                    ? "View original report"
                    : "Investigate source"}{" "}
                  ↗
                </a>
              )}
              {d.originalUrl && d.url !== d.originalUrl && (
                <a href={d.url} target="_blank" rel="noreferrer">
                  Source page ↗
                </a>
              )}
              {d.reviewId && (
                <a href={"/founder/assessments/" + d.reviewId}>
                  View existing review →
                </a>
              )}
              {canRun && act && (
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Start a private free review of this report? Only continue if you have permission to submit it for AI processing.",
                      )
                    )
                      act("snapshot", item, true);
                  }}
                >
                  Run free review
                </button>
              )}
              {draft &&
                person &&
                ["Investigate source", "Requires original document"].includes(
                  readiness,
                ) && (
                  <button
                    onClick={() =>
                      draft(organisation, person, {
                        subject: "Could you share " + d.name + "?",
                        body:
                          "Hi " +
                          person.data.name.split(" ")[0] +
                          ",\n\nCould you share the original copy of " +
                          d.name +
                          (d.period ? " (" + d.period + ")" : "") +
                          "? A link to the full publication would be great.\n\nThanks,\nMarcus",
                      })
                    }
                  >
                    Draft request for original
                  </button>
                )}
              {editor && (
                <button onClick={() => editor("report", org.id, item)}>
                  Edit source
                </button>
              )}
              {editor && type !== reportTypes[4] && (
                <button onClick={() => editor("review", org.id, item)}>
                  Link review & notes
                </button>
              )}
            </div>
          </div>
        );
      })}
    </details>
  );
}
