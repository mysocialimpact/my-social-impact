"use client";
import { useState } from "react";
import { Intake } from "@/components/intake";
import { Snow } from "@/components/challenge-gift";
import { audiences, groupOf, type Group } from "@/lib/challenge";
import type { Region } from "@/lib/challenge-regions";
import s from "./style.module.css";
const sectors = {
  bcorp: "3,000+",
  enterprise: "≈100,000",
  charity: "≈200,000",
};
const descriptions = {
  bcorp: "Certified businesses",
  enterprise: "Businesses with a social purpose",
  charity: "Registered charities and NGOs",
};
export function CampaignHero({
  region,
  requested,
  festive,
  enabled,
}: {
  region: Region;
  requested?: string;
  festive: boolean;
  enabled: boolean;
}) {
  const africa = region === "africa";
  const group = groupOf(requested);
  const [types, select] = useState<Group[]>(requested === group ? [group] : []);
  return (
    <>
      <header className={s.hero}>
        {festive && <Snow />}
        {africa && <div aria-hidden className={s.ripple} />}
        <div className={s.inside}>
          <div className={s.lead}>
            <div className={s.label}>
              {africa
                ? "Open across Africa"
                : festive
                  ? "A Christmas gift for"
                  : "A free UK review for"}
            </div>
            <ul className={s.audiences} aria-label="Who can take part">
              {Object.entries(audiences).map(([key, name]) => (
                <li key={key}>{name}</li>
              ))}
            </ul>
            <h1>
              The Great
              <br />
              {africa ? "African" : "British"} Impact
              <br />
              <span>Challenge.</span>
            </h1>
            <h2>Five minutes. Everyone wins.</h2>
            <p>
              {africa
                ? "Upload your PDF for a free score and practical feedback. Sign in afterwards to save your full digital report."
                : "Drop in your PDF to see your free score and first findings. Sign in afterwards to save your review and open the full digital report."}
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
              festive={festive}
              hero
              enabled={enabled}
            />
            <p>Your PDF and individual results stay private.</p>
          </div>
        </div>
      </header>
      <section className={s.selector} id="who" aria-labelledby="who-title">
        <div className={s.label}>
          {africa ? "Across Africa" : "Across the UK"}
        </div>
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
                {africa ? (
                  <small>{descriptions[key]}</small>
                ) : (
                  <small>
                    {sectors[key]}{" "}
                    {key === "charity" ? "charities" : "in the UK"}
                  </small>
                )}
              </button>
            );
          })}
        </div>
        <div className={s.cardNote}>
          {africa ? (
            <p>
              Open to every African country. Our first outreach is in Uganda,
              Kenya, Tanzania and Rwanda.
            </p>
          ) : (
            <details>
              <summary>Approximate UK sector sizes · sources</summary>
              <p>
                These estimates describe overlapping sectors. Sources include{" "}
                <a href="https://bcorporation.uk/">B Lab UK</a>,{" "}
                <a href="https://www.socialenterprise.org.uk/all-about-social-enterprise/">
                  Social Enterprise UK
                </a>{" "}
                and the charity registers for{" "}
                <a href="https://register-of-charities.charitycommission.gov.uk/en/sector-data">
                  England and Wales
                </a>
                , <a href="https://www.oscr.org.uk/">Scotland</a> and{" "}
                <a href="https://www.charitycommissionni.org.uk/charity-search/">
                  Northern Ireland
                </a>
                . The charity estimate excludes unregistered NGOs.
              </p>
            </details>
          )}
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
