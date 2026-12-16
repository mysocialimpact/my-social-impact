export function ReportCycle() {
  return (
    <figure
      className="report-cycle"
      aria-label="Draft, review, improve, repeat, then return to your draft. Continuous improvement."
    >
      <span className="cycle-draft">Draft</span>
      <span className="cycle-review">Review</span>
      <span className="cycle-improve">Improve</span>
      <span className="cycle-repeat">Repeat</span>
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <i aria-hidden="true" />
      <figcaption>
        Continuous
        <br />
        improvement
      </figcaption>
    </figure>
  );
}
