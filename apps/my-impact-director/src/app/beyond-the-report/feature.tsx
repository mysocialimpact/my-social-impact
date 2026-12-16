import { profiles, type PortraitKey } from "./portrait/profiles";
import { Demo } from "./examples";
import { Contents, Arrow, Portrait } from "./contents";
import s from "./feature.module.css";

export function Feature({ identity }: { identity?: PortraitKey }) {
  return (
    <article className={s.feature} id="opening">
      <Contents />
      <div className={s.wrap}>
        <div className={s.hero}>
          <div className={s.intro}>
            <div className={s.label}>The future of impact management</div>
            <h1>
              HUMAN-LED.
              <br />
              <span>AI-POWERED.</span>
            </h1>
            <p>
              Imagine if every organisation had its own Impact Director. Whether
              you have a dedicated impact team or one person juggling several
              roles, agentic AI could extend their expertise and help them make
              a greater impact.
            </p>
            <div className={s.smallAudience}>
              For charities, NGOs, B Corps, social enterprises, corporates and
              brands, investors and funders.
            </div>
            <a className={s.cta} href="#purpose">
              Explore the vision <Arrow angle={90} />
            </a>
          </div>
          <Portrait identity={identity} />
        </div>
      </div>
      <div className={s.audiences}>
        {[
          "Charities",
          "NGOs",
          "B Corps",
          "Social enterprises",
          "Corporates and brands",
          "Investors and funders",
        ].map((a) => (
          <span key={a}>{a}</span>
        ))}
      </div>
      <Demo />
      <aside className={s.credit}>
        <div className={s.wrap}>
          {identity ? (
            <span>
              Portrait of {profiles[identity].name} · My Impact Director
            </span>
          ) : (
            <span>
              Digital portrait adapted from{" "}
              <a href="https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith">
                Infinite, 3D Head Scan
              </a>{" "}
              by Lee Perry-Smith,{" "}
              <a href="https://www.triplegangers.com/">Triplegangers</a> ·{" "}
              <a href="https://creativecommons.org/licenses/by/3.0/">
                CC BY 3.0
              </a>
            </span>
          )}
          <a href="#opening">Back to top ↑</a>
        </div>
      </aside>
    </article>
  );
}
