import s from "./feature.module.css";

const assignments = [
  {
    role: "Experienced impact lead",
    purpose: "Keep smaller enterprises in the picture",
    work: [
      "The impact lead owns the policy interpretation, priorities and recommendation to procurement.",
      "Use the approved supplier register, policy and tender options to compare spend and supplier numbers by size. List uncertainties.",
      "Marcus challenges the assumptions behind the preferred option with the lead before the quarterly decision.",
      "A one-page comparison for each quarterly review. Revisit the brief together after the next tender.",
    ],
  },
  {
    role: "Small team",
    purpose: "Find out whether local connections last",
    work: [
      "The operations director agrees the question with participants. Session staff ask it and record replies. The director decides what to change.",
      "Summarise the agreed attendance totals and anonymised follow-up notes. Separate recurring themes from isolated comments.",
      "Marcus helps choose a proportionate measure, set up the review and guide the team through the first discussion.",
      "A monthly discussion sheet showing attendance, replies and gaps. Review the question and workload together after three sessions.",
    ],
  },
];
const jobs = [
  "Your team",
  "AI assistance",
  "Agreed professional help",
  "Output & rhythm",
];

export function Brief() {
  return (
    <div className={s.brief}>
      <div className={s.badge}>
        Illustrative working brief · Proposed capability
      </div>
      <fieldset>
        <legend>Compare assignments</legend>
        {assignments.map(({ role }, i) => (
          <label key={role}>
            <input type="radio" name="assignment" defaultChecked={!i} />
            {role}
          </label>
        ))}
        {assignments.map(({ role, purpose, work }) => (
          <div key={role} className={s.sheet}>
            <h3>{purpose}</h3>
            <dl>
              {work.map((value, i) => (
                <div key={jobs[i]}>
                  <dt>{jobs[i]}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </fieldset>
    </div>
  );
}

const eligible = 60,
  responses = 30,
  employed = 18;
const groups = [
  { count: employed, title: "reported sustained employment" },
  {
    count: responses - employed,
    title: "replied without reporting that outcome",
  },
  { count: eligible - responses, title: "didn’t reply. Outcome unknown" },
];
export function Dashboard() {
  return (
    <div className={s.dashboard}>
      <div className={s.badge}>Proposed dashboard · All data illustrative</div>
      <h3>Employment at six months</h3>
      <p>Follow-ups due July–September 2026 · Updated 5 October 2026</p>
      <div className={s.stats}>
        <div>
          <b>{(100 * employed) / responses}%</b>of respondents reported
          sustained employment
        </div>
        <div>
          <b>{(100 * responses) / eligible}%</b>response rate ({responses} of{" "}
          {eligible} eligible participants)
        </div>
      </div>
      <div className={s.chart}>
        <div className={s.dots} aria-hidden="true">
          {groups.map(({ count, title }, i) =>
            Array.from({ length: count }, (_, j) => (
              <i key={title + j} data-group={i} />
            )),
          )}
        </div>
        <ul>
          {groups.map(({ count, title }, i) => (
            <li key={title}>
              <i data-group={i} />
              <b>{count}</b> {title}
            </li>
          ))}
        </ul>
      </div>
      <p>
        We can’t say that the programme caused the employment or assume the same
        outcome rate for everyone.
      </p>
      <details>
        <summary>Inspect the measure</summary>
        <dl>
          <div>
            <dt>Definition</dt>
            <dd>
              People who said they’d stayed in paid work throughout the six
              months since leaving, divided by everyone who replied.
            </dd>
          </div>
          <div>
            <dt>Sources &amp; limits</dt>
            <dd>
              Programme leaver register and self-reported survey replies. No
              employer verification. People who replied may differ from those we
              missed.
            </dd>
          </div>
          <div>
            <dt>Management question</dt>
            <dd>
              Would different contact times help us reach people before deciding
              whether to expand?
            </dd>
          </div>
          <div>
            <dt>Action &amp; owner</dt>
            <dd>
              Programme manager to trial evening calls. Review on 12 November
              2026.
            </dd>
          </div>
        </dl>
      </details>
    </div>
  );
}
