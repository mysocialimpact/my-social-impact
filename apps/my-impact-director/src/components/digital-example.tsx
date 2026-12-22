"use client";

import { useState } from "react";
import s from "./digital-example.module.css";

// Migrateful Impact Report 2024/25, p. 23. Combined figures are as published.
const groups = [
  { name: "All", knowledge: 42, attitudes: 20 },
  { name: "Public", knowledge: 40, attitudes: 18 },
  { name: "Corporate", knowledge: 48, attitudes: 24 },
];

export function DigitalExample() {
  const [group, select] = useState(groups[0]);
  return (
    <figure className={s.example}>
      <figcaption>
        <b>Digitisation demo · Migrateful</b>
        <a href="https://www.migrateful.org/wp-content/uploads/2026/04/Migrateful-Impact-Report-2425.pdf#page=23">
          2024/25 impact report · p. 23 (PDF) ↗
        </a>
      </figcaption>
      <div className={s.comparison}>
        <div className={s.source}>
          <div className={s.label}>From the PDF · selected figures</div>
          <table>
            <caption>After a cookery class</caption>
            <thead>
              <tr>
                <th scope="col">Classes</th>
                <th scope="col">More knowledge</th>
                <th scope="col">Warmer attitudes</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.name}>
                  <th scope="row">{g.name}</th>
                  <td>{g.knowledge}%</td>
                  <td>{g.attitudes}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={s.chart}>
          <div className={s.label}>Interactive · choose a class type</div>
          <div className={s.filters}>
            {groups.map((g) => (
              <button
                type="button"
                key={g.name}
                aria-pressed={group === g}
                onClick={() => select(g)}
              >
                {g.name}
              </button>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div className={s.line}>
              <b>{group.knowledge}%</b> learnt more about migrants’
              circumstances
            </div>
            <div className={s.track}>
              <div style={{ width: group.knowledge + "%" }} />
            </div>
            <div className={s.line}>
              <b>{group.attitudes}%</b> felt more warmly towards migrants
            </div>
            <div className={s.track}>
              <div style={{ width: group.attitudes + "%" }} />
            </div>
          </div>
        </div>
      </div>
      <div className={s.credit}>
        488 survey respondents across all classes. Independent demonstration
        using published data.
      </div>
    </figure>
  );
}
