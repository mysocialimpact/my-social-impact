"use client";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { kpis } from "./indicators";
import { roles } from "./remit";
import { methods } from "./methods";
import { challenges } from "./people";
import { aims } from "./purpose";
import { Arrow } from "./contents";
import { useStage } from "./studio";
import type { InputProps } from "./knowledge";
import f from "./feature.module.css";
import d from "./demo.module.css";

export type Choice = {
  id: number;
  owner: string;
  action: string;
  done: boolean;
};
type Props = InputProps & {
  focus: number;
  setFocus: (i: number) => void;
  stage: number;
  role: number;
  expert: boolean;
  method: number;
  voice: number;
  actions: Choice[];
  setActions: Dispatch<SetStateAction<Choice[]>>;
  reset: () => void;
};
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

function Landscape({
  focus,
  month,
  select,
  target,
}: {
  focus: number;
  month: number;
  select: (i: number) => void;
  target: boolean;
}) {
  const kpi = kpis[focus];
  const points = useRef(kpi.data.slice());
  const { ref } = useStage((ctx, w, h, t, dt, still) => {
    const pad = w / 24,
      D = (w - 2 * pad) / 11;
    const easing = still ? 1 : 1 - Math.exp(-dt * 9);
    const data = points.current;
    data.forEach((v, i) => (data[i] = v + (kpi.data[i] - v) * easing));
    const y = (v: number) => h * 0.94 - (h * 0.91 * v) / 100;
    const x = (i: number) => pad + i * D;
    ctx.strokeStyle = "#343434";
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo(x(i), 0);
      ctx.lineTo(x(i), h);
      ctx.stroke();
    }
    // Cubic interpolation hits each monthly observation exactly. Contours below
    // the series form a single surface, with the upper edge marking the KPI.
    function contour(row: number) {
      const curve = new Path2D();
      for (let i = 0; i <= 11; i++) {
        const X = x(i) + row * D * 0.32,
          Y = y(data[i]) * (1 - row) + h * 0.98 * row;
        if (!i) curve.moveTo(X, Y);
        else
          curve.bezierCurveTo(
            X - D * 0.5,
            y(data[i - 1]) * (1 - row) + h * 0.98 * row,
            X - D * 0.5,
            Y,
            X,
            Y,
          );
      }
      return curve;
    }
    for (let i = 47; i >= 0; i--) {
      const m = i / 48;
      ctx.lineWidth = i === 0 ? 3 : 1;
      ctx.strokeStyle =
        "rgba(255," +
        (75 + Math.round(44 * (1 - m))) +
        ",29," +
        (i === 0 ? 1 : 0.75 - m * 0.71) +
        ")";
      ctx.stroke(contour(m));
    }
    if (target) {
      ctx.strokeStyle = "#cdcdcd";
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(pad, y(kpi.target));
      ctx.lineTo(w - pad, y(kpi.target));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const px = x(month),
      py = y(data[month]);
    ctx.strokeStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ff592b";
    ctx.fill();
  });
  return (
    <div className={d.graph}>
      <canvas ref={ref} aria-hidden="true" />
      <div aria-hidden="true">
        {months.map((m, i) => (
          <span key={m} data-selected={i === month}>
            {m}
          </span>
        ))}
      </div>
      <input
        type="range"
        min="0"
        max="11"
        step="1"
        value={month}
        aria-label="Review month"
        aria-valuetext={months[month] + ", " + kpi.data[month] + "%"}
        onChange={(e) => select(+e.target.value)}
      />
    </div>
  );
}

export function Dashboard(p: Props) {
  const {
    focus,
    setFocus,
    actions,
    setActions,
    inputs,
    role,
    stage,
    method,
    expert,
    voice,
  } = p;
  const [month, select] = useState(11);
  const [strategy, evidence, voices, handover] = inputs;
  const k = kpis[focus],
    action = actions.find((v) => v.id === focus);
  const items = actions.filter((v) => !v.done).length;
  const proposed = voices
    ? k.prompt
    : !evidence
      ? "What would count as evidence?"
      : aims[stage];
  const direction = k.data[month] - k.data[Math.max(0, month - 1)];
  const summary = !evidence
    ? "No evidence shared"
    : month === 0
      ? "First reading"
      : direction === 0
        ? "No change"
        : (direction > 0 ? "+" : "") +
          direction +
          " pts since " +
          months[month - 1];
  const add = (option: string) =>
    setActions((a) => [
      ...a.filter((v) => v.id !== focus),
      { id: focus, action: option, owner: k.owner, done: false },
    ]);
  const remove = (id: number) =>
    setActions((a) => a.filter((v) => v.id !== id));
  return (
    <section className={d.management} id="dashboard">
      <div className={f.wrap}>
        <div className={d.head}>
          <h2>
            SEE WHAT MATTERS.
            <br />
            <span>ACT ON WHAT YOU LEARN.</span>
          </h2>
          <p>
            Imagine managing impact as regularly as you manage your finances.
            Set your priority. Scrub through monthly KPIs. Decide what to
            change.
          </p>
        </div>
        <div className={d.display}>
          <div className={d.bar}>
            <span>
              Impact dashboard <i /> <small>Future concept · Sample data</small>
            </span>
            <button
              onClick={() => {
                p.reset();
                select(11);
              }}
            >
              ↺ &nbsp; Reset demo
            </button>
          </div>
          <div
            className={d.indicators}
            role="group"
            aria-label="Choose an organisational KPI"
          >
            {kpis.map(({ name, data }, i) => (
              <button
                key={name}
                aria-pressed={focus === i}
                onClick={() => setFocus(i)}
              >
                <span>{name}</span>
                <strong>{evidence ? data[month] + "%" : "—"}</strong>
                {evidence && (
                  <svg aria-hidden="true" viewBox="0 0 132 70">
                    <path
                      d={
                        "M" +
                        data
                          .map((v, j) => 5 + j * 11 + " " + (88 - v))
                          .join(" L")
                      }
                      stroke="currentColor"
                      strokeWidth="2"
                      fill="none"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>
          <div className={d.views}>
            <div className={d.reading}>
              <div className={d.month} aria-live="polite">
                <strong>
                  {evidence ? months[month] + " · " : ""}
                  {summary}
                </strong>
                {strategy && <span>Target {k.target}%</span>}
              </div>
              {evidence ? (
                <Landscape {...{ month, focus, select }} target={strategy} />
              ) : (
                <button className={d.connect} onClick={() => p.toggle(1)}>
                  + Connect sample evidence
                </button>
              )}
              <p>{k.definition}</p>
              {strategy && evidence && (
                <p className={d.gap} aria-live="polite">
                  {k.data[month] === k.target
                    ? "On target"
                    : Math.abs(k.data[month] - k.target) +
                      " percentage points " +
                      (k.data[month] > k.target ? "above" : "below") +
                      " target"}
                </p>
              )}
              <div className={d.controls}>
                <a href="#context">
                  Edit inputs <Arrow angle={-90} />
                </a>
                <button onClick={() => p.toggle(2)} aria-pressed={voices}>
                  {voices ? "− Remove" : "+ Add"} people’s voices
                </button>
              </div>
            </div>
            <div className={d.agenda}>
              <div className={d.micro}>Management discussion</div>
              <h3 key={proposed} aria-live="polite">
                {proposed}
              </h3>
              {expert && (
                <p>
                  <b>{voice ? "Chris" : "Marcus"}</b> · {challenges[voice]}
                </p>
              )}
              {method !== 0 && <p>{methods[method].question}</p>}
              {voices && <p className={d.listen}>{k.voices}</p>}
              {handover && <p>{k.before}</p>}
              <div className={d.tags}>
                <a href="#brief">AI · {roles[role].name}</a>
                <a href="#methods" title={methods[method].question}>
                  {methods[method].focus}
                </a>
                <a href={expert ? "#people" : "#brief"}>
                  {expert ? (voice ? "Chris" : "Marcus") : "Team review"}
                </a>
              </div>
              {action ? (
                <div className={d.confirm}>
                  <strong>✓ {action.action}</strong>
                  <p>
                    {k.owner} · {action.done ? "Reviewed" : "Next meeting"}
                  </p>
                  <button onClick={() => remove(focus)}>Reopen decision</button>
                </div>
              ) : (
                <>
                  <div className={d.micro}>Agree a next action</div>
                  {(evidence ? k.actions : [k.gap]).map((v) => (
                    <button className={d.option} key={v} onClick={() => add(v)}>
                      {v}
                      <Arrow />
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
          <div className={d.log}>
            <div className={d.micro}>Action log · {items} open</div>
            {!actions.length && <span>Decisions and owners appear here.</span>}
            {actions.map((v) => (
              <div key={v.id}>
                <button
                  aria-pressed={v.done}
                  onClick={() =>
                    setActions((old) =>
                      old.map((a) =>
                        a.id === v.id ? { ...a, done: !a.done } : a,
                      ),
                    )
                  }
                >
                  <i>{v.done ? "✓" : ""}</i>
                  {v.done ? "Reviewed" : "Mark reviewed"}
                </button>
                <strong>{v.action}</strong>
                <span>{v.owner} · Next meeting</span>
                <button
                  aria-label={"Remove " + v.action}
                  onClick={() => remove(v.id)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
