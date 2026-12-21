"use client";
import { useState } from "react";
import { Intake } from "@/components/intake";

import { audiences, groupOf, type Group } from "@/lib/challenge";
import type { Region } from "@/lib/challenge-regions";
import s from "./style.module.css";

const descriptions = {
  bcorp: "Certified businesses",
  enterprise: "Businesses with a social purpose",
  charity: "Registered charities and NGOs",
};
export function CampaignHero({
  region,
  requested,

  enabled,
}: {
  region: Region;
  requested?: string;

  enabled: boolean;
}) {
  const group = groupOf(requested);
  const [types, select] = useState<Group[]>(requested === group ? [group] : []);
  return (
    <>
      <header className={s.hero}>
        <div aria-hidden className={s.ripple} />
        <div className={s.inside}>
          <div className={s.lead}>
            <div className={s.label}>Open across Africa</div>
            <ul className={s.audiences} aria-label="Who can take part">
              {Object.entries(audiences).map(([key, name]) => (
                <li key={key}>{name}</li>
              ))}
            </ul>
            <h1>
              The Great
              <br />
              African Impact
              <br />
              <span>Challenge.</span>
            </h1>
            <h2>Five minutes. Everyone wins.</h2>
            <p>
              Join for free. Get your Social Impact Excellence Snapshot and
              compare with similar organisations as benchmarks grow.{" "}
              <strong>No purchase needed.</strong>
            </p>
            <a className={s.down} href="#who">
              Who can join? ↓
            </a>
            {"　"}
            <a className={s.down} href="#benchmark">
              Live progress ↓
            </a>
          </div>
          <div className={s.intake}>
            <Intake
              challenge
              region={region}
              selection={types}
              initialGroup={group}
              festive={false}
              hero
              enabled={enabled}
            />
            <p>Your report and individual results stay private.</p>
          </div>
        </div>
      </header>
      <section className={s.selector} id="who" aria-labelledby="who-title">
        <div className={s.label}>Across Africa</div>
        <h2 id="who-title">Who’s it for?</h2>
        <p>
          You can belong to more than one group. Select any that apply to
          prefill your details after sign-in, or go straight to your review.
        </p>
        <div className={s.cards}>
          {(Object.keys(audiences) as Group[]).map((key, i) => {
            const active = types.includes(key);
            return (
              <button
                type="button"
                key={key}
                aria-pressed={active}
                onClick={() =>
                  select(
                    active ? types.filter((x) => x !== key) : [...types, key],
                  )
                }
              >
                <span>
                  0{i + 1}
                  <b aria-hidden>{active ? "✓" : "+"}</b>
                </span>
                <strong>{audiences[key]}</strong>
                <small>{descriptions[key]}</small>
              </button>
            );
          })}
        </div>
        <div className={s.cardNote}>
          <p>
            Open to every African country. Our first outreach is in Uganda,
            Kenya, Tanzania and Rwanda.
          </p>
          <a
            href="#upload"
            className={s.join}
            onClick={() => document.getElementById("hero-report-file")?.focus()}
          >
            Start my free review ↑
          </a>
        </div>
      </section>
    </>
  );
}
