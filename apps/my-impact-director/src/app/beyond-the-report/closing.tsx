"use client";
import { useRef, useState } from "react";
import { Arrow } from "./contents";
import s from "./closing.module.css";
import f from "./feature.module.css";

export function Closing({ brief }: { brief: string[][] }) {
  const [copied, copy] = useState(false);
  const [name, rename] = useState("");
  const heading = (name.trim() || "My organisation") + " / Impact Director";
  const file =
    heading +
    "\nIllustrative working brief · for discussion\n\n" +
    brief
      .map(([label, value]) => label.toUpperCase() + "\n" + value)
      .join("\n\n") +
    "\n\nMy Impact Director · www.myimpactdirector.com";
  const paper = useRef<HTMLDivElement>(null);
  function download() {
    const url = URL.createObjectURL(
      new Blob([file], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-impact-director-brief.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    copy(true);
  }
  return (
    <>
      <section className={s.today} id="report">
        <div className={f.wrap}>
          <div>
            <div className={f.label}>Available now</div>
            <h2>
              ITS FIRST JOB
              <br />
              IS READY.
            </h2>
          </div>
          <div>
            <h3>Improve your impact report.</h3>
            <p>
              Bring a draft or published PDF. Start with a free Social Impact Excellence Snapshot.{" "}
              <a href="/ongoing-impact-support">Ongoing human support</a> is
              available too.
            </p>
            <a className={f.cta} href="/review">
              Review my report for free <Arrow />
            </a>
          </div>
        </div>
      </section>
      <section id="invitation" className={s.end}>
        <div className={f.wrap}>
          <div>
            <div className={f.label}>Shape the future</div>
            <h2>
              What could this make possible <span>for your organisation?</span>
            </h2>
            <p>
              I’d love to work with organisations and experienced impact
              professionals. Bring a responsibility you know inside out. Let’s
              design, test and adopt AI that extends your expertise. How we work
              together is open for discussion.
            </p>
            <a className={f.cta} href="/about#contact">
              Talk to Marcus <Arrow angle={-45} />
            </a>
          </div>
          <div
            className={s.stack}
            onPointerMove={(e) => {
              if (
                e.pointerType !== "mouse" ||
                matchMedia("(prefers-reduced-motion: reduce)").matches
              )
                return;
              const b = e.currentTarget.getBoundingClientRect();
              if (paper.current)
                paper.current.style.transform =
                  "rotateX(" +
                  (0.5 - (e.clientY - b.y) / b.height) * 6 +
                  "deg) rotateY(" +
                  ((e.clientX - b.x) / b.width - 0.5) * 6 +
                  "deg)";
            }}
            onPointerLeave={() => {
              if (paper.current) paper.current.style.transform = "";
            }}
          >
            <div className={s.paper} ref={paper}>
              <div className={s.top}>
                <strong>
                  MY IMPACT
                  <br />
                  <span>DIRECTOR.</span>
                </strong>
                <small>
                  For discussion
                  <br />
                  Illustrative brief
                </small>
              </div>
              <label>
                Make this brief yours
                <input
                  value={name}
                  maxLength={65}
                  placeholder="Your organisation"
                  onChange={(e) => {
                    rename(e.target.value);
                    copy(false);
                  }}
                />
              </label>
              <dl>
                {brief.map(([title, value], i) => (
                  <div key={i}>
                    <dt>{title}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <button onClick={download}>
                {copied ? "Download again" : "Download your brief"}
                <Arrow angle={90} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
