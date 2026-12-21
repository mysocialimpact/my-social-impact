import { useState } from "react";
import {
  dailyLimit,
  dailyQueue,
  datedAfter,
  linkedinNote,
  type DailyAction,
} from "@/lib/bi/daily";
import { totals, type Place } from "@/lib/bi/mission";
import type { Data, Item, Opportunity } from "@/lib/bi/model";
import "./daily.css";

type Props = {
  rows: Opportunity[];
  places: Place[];
  choices: Map<string, string>;
  today: string;
  reviewSend?: (draft: Item) => void;
  approve: (draft: Item) => void;
  matchesView: (o: Opportunity) => boolean;
  open: (id: string, view?: number) => void;
  draft: (o: Opportunity, person: Item, data?: Data) => void;
  save: (
    kind: string,
    org: string,
    data: Data,
    item?: Item,
    person?: string,
    message?: string,
  ) => void;
};

function DailyRow({
  action,
  today,
  open,
  draft,
  approve,
  reviewSend,
  save,
}: Pick<
  Props,
  "today" | "open" | "draft" | "approve" | "save" | "reviewSend"
> & {
  action: DailyAction;
}) {
  const {
    o,
    person,
    reason,
    evidence,
    direct,
    gmail,
    linkedinThread,
    linkedinProfile,
    method,
    report,
  } = action;
  const [panel, setPanel] = useState<
    "sent" | "snooze" | "hold" | "linkedin" | "approve"
  >();
  const [date, setDate] = useState("");
  const [note, setNote] = useState(() => linkedinNote(action));
  const [feedback, setFeedback] = useState("");
  const tomorrow = datedAfter(today, 1);

  function edit(value: typeof panel, initial = "") {
    setDate(initial);
    setFeedback("");
    setPanel(value);
  }

  return (
    <article className="daily-row">
      <div className="daily-context">
        <button className="daily-name" onClick={() => open(person.id)}>
          {person.data.name}
        </button>
        <p>
          {o.org.data.name}
          {person.data.title ? " · " + person.data.title : ""}
        </p>
        <p className="daily-evidence">
          {evidence?.data.type || evidence?.data.name || "Reply recorded"}
          {action.last && " · Last contact " + action.last}
        </p>
      </div>
      <div className="daily-reason">
        <strong>{reason}</strong>
        {action.next && <p>{action.next}</p>}
        <div className="daily-links">
          {gmail && (
            <a href={gmail} target="_blank" rel="noreferrer">
              Gmail thread ↗
            </a>
          )}
          {(linkedinThread || linkedinProfile) && (
            <a
              href={linkedinThread || linkedinProfile}
              target="_blank"
              rel="noreferrer"
            >
              {linkedinThread ? "LinkedIn conversation" : "LinkedIn profile"} ↗
            </a>
          )}
          {report && (
            <button onClick={() => open(report.org || o.org.id)}>
              {report.data.reviewStatus === "Reviewed"
                ? "Private review"
                : "Report evidence"}{" "}
              →
            </button>
          )}
          {direct && <small>{direct}</small>}
        </div>
      </div>
      <div className="daily-actions">
        <button
          className="bi-primary"
          onClick={() => {
            if (method === "LinkedIn") {
              edit("linkedin");
            } else {
              draft(
                o,
                person,
                action.reply
                  ? {
                      subject: "Following up",
                      body:
                        "Hi " +
                        person.data.name.trim().split(/\s+/)[0] +
                        ",\n\nThanks for getting back to me. I'd be happy to pick up our conversation.\n\nMarcus",
                    }
                  : undefined,
              );
            }
          }}
        >
          {method === "LinkedIn"
            ? "Draft LinkedIn message"
            : action.draft
              ? "Review email draft"
              : "Prepare email draft"}
        </button>
        <div className="daily-links">
          {method === "Email" &&
            action.draft?.data.stage === "Draft prepared" &&
            o.ready && (
              <button onClick={() => edit("approve")}>
                Review for approval
              </button>
            )}
          {method === "Email" &&
            action.draft?.data.stage === "Approved" &&
            reviewSend && (
              <button onClick={() => reviewSend(action.draft!)}>
                Review before sending
              </button>
            )}
          <button onClick={() => edit("sent", datedAfter(today, 7))}>
            Record message sent
          </button>
          <button onClick={() => edit("snooze", tomorrow)}>Snooze</button>
          <button onClick={() => edit("hold")}>Put on hold</button>
        </div>
      </div>
      {panel && (
        <form
          className="daily-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (panel === "approve" && action.draft) {
              approve(action.draft);
            } else if (panel === "sent") {
              save(
                "relationship",
                o.org.id,
                {
                  name: method + " message sent",
                  type:
                    method === "Email"
                      ? "Founder email sent"
                      : "Founder LinkedIn message sent",
                  lastContact: today,
                  followUp: date,
                  stage: [
                    "Meeting arranged",
                    "Opportunity",
                    "Customer",
                  ].includes(o.latest.stage)
                    ? o.latest.stage
                    : "Contacted",
                  ...(gmail && method === "Email"
                    ? { thread: gmail }
                    : linkedinThread
                      ? { thread: linkedinThread }
                      : {}),
                },
                undefined,
                person.id,
                "Message recorded. Follow-up due " + date + ".",
              );
            } else if (panel === "snooze") {
              save(
                "policy",
                o.org.id,
                { snoozeUntil: date },
                o.children.find((x) => x.kind === "policy"),
                undefined,
                "Snoozed until " + date + ".",
              );
            } else if (panel === "hold") {
              save(
                "relationship",
                o.org.id,
                { name: "Founder placed outreach on hold", hold: "Yes" },
                undefined,
                undefined,
                "Outreach on hold. You can lift it in the organisation’s relationship history.",
              );
            }
          }}
        >
          {panel === "approve" && action.draft ? (
            <>
              <p>
                <strong>{action.draft.data.subject}</strong> ·{" "}
                {action.draft.data.recipient}
              </p>
              <p className="daily-draft">{action.draft.data.body}</p>
              <button type="submit" className="bi-primary">
                Approve email draft without sending
              </button>
            </>
          ) : panel === "linkedin" ? (
            <>
              <label>
                LinkedIn message
                <textarea
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <button
                type="button"
                disabled={!note.trim()}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(note);
                    setFeedback(
                      "Copied. Open the conversation to paste and send it yourself.",
                    );
                  } catch {
                    setFeedback(
                      "Copy didn’t work. Select the text in the box and copy it.",
                    );
                  }
                }}
              >
                Copy message
              </button>
              <a
                href={linkedinThread || linkedinProfile}
                target="_blank"
                rel="noreferrer"
              >
                Open LinkedIn ↗
              </a>
              {feedback && <p role="status">{feedback}</p>}
            </>
          ) : (
            <>
              {panel === "sent" && (
                <p>Use this after you’ve sent the {method} message yourself.</p>
              )}
              {panel === "hold" ? (
                <p>
                  Pause outreach for {o.org.data.name} until you lift the hold.
                </p>
              ) : (
                <label>
                  {panel === "sent" ? "Next follow-up date" : "Show again on"}{" "}
                  <input
                    type="date"
                    min={tomorrow}
                    value={date}
                    required
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
              )}
              <button className="bi-primary" type="submit">
                {panel === "sent"
                  ? "Save sent message"
                  : panel === "snooze"
                    ? "Save snooze"
                    : "Confirm outreach hold"}
              </button>
            </>
          )}
          <button type="button" onClick={() => edit(undefined)}>
            Close
          </button>
        </form>
      )}
    </article>
  );
}

export function Daily(props: Props) {
  const { rows, places, choices, today, matchesView, open } = props;
  const { actions, touches, eligible } = dailyQueue(
    rows,
    places,
    choices,
    today,
    matchesView,
  );
  const results = totals(places);
  const leads = rows.filter(
    (o) =>
      !o.org.blocked &&
      ["Opportunity", "Meeting arranged"].includes(o.latest.stage),
  );
  return (
    <section className="daily" aria-label="Today’s warm outreach">
      <header className="daily-header">
        <div>
          <h2>Today’s warm outreach</h2>
          <p>
            {touches.length} of {dailyLimit} messages recorded today
            {eligible > actions.length
              ? " · " + (eligible - actions.length) + " more eligible"
              : ""}
          </p>
        </div>
        <button onClick={() => open("", 0)}>
          Mission 50{" "}
          <strong>
            {results.paid}/50 paid · £{results.revenue.toLocaleString("en-GB")}{" "}
            · {results.held}/50 meetings held
          </strong>
        </button>
      </header>
      {actions.length ? (
        actions.map((action) => (
          <DailyRow key={action.person.id} {...props} action={action} />
        ))
      ) : (
        <p className="daily-empty">
          {touches.length >= dailyLimit
            ? "Today’s five messages are recorded."
            : "No warm follow-ups in this view."}{" "}
          <button onClick={() => open("", 4)}>
            Browse warm relationships →
          </button>
        </p>
      )}
      <details className="daily-leads">
        <summary>Open leads · {leads.length}</summary>
        {leads.length ? (
          leads.map((o) => (
            <div key={o.org.id}>
              <button onClick={() => open(o.org.id)}>
                {o.org.data.name} →
              </button>
              <span>
                {o.latest.stage} ·{" "}
                {o.latest.nextAction || "Record the agreed next step"}
                {o.latest.followUp && " · " + o.latest.followUp}
              </span>
            </div>
          ))
        ) : (
          <p>
            Record an opportunity or meeting in the relationship history to
            track it here.
          </p>
        )}
      </details>
    </section>
  );
}
